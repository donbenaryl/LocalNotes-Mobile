import { Linking } from 'react-native';
import { toast } from '@/components/ui/Toast';
import {
  buildMapDirectionTarget,
  mapAppsForPlatform,
  openMapApp,
  type OpenMapAppMessages,
} from '@/utils/mapDirections';

jest.mock('react-native', () => ({
  Linking: {
    canOpenURL: jest.fn(),
    openURL: jest.fn(),
  },
  Platform: { OS: 'ios' },
}));

jest.mock('@/components/ui/Toast', () => ({
  toast: { error: jest.fn() },
}));

const destination = {
  latitude: 14.5995,
  longitude: 120.9842,
  label: 'Cafe Luna',
};

const messages: OpenMapAppMessages = {
  appName: 'Google Maps',
  unavailable: 'Google Maps is not available on this device.',
  failed: 'Could not open Google Maps.',
  failedHint: 'Make sure Google Maps is installed and updated on this device.',
  errorTitle: 'Error',
};

const canOpenURL = Linking.canOpenURL as jest.Mock;
const openURL = Linking.openURL as jest.Mock;
const toastError = toast.error as jest.Mock;

beforeEach(() => {
  canOpenURL.mockReset();
  openURL.mockReset();
  toastError.mockReset();
  canOpenURL.mockResolvedValue(true);
  openURL.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('mapAppsForPlatform', () => {
  it('includes Apple Maps on iOS', () => {
    expect(mapAppsForPlatform('ios')).toEqual(['google', 'apple', 'waze']);
  });

  it('omits Apple Maps on Android', () => {
    expect(mapAppsForPlatform('android')).toEqual(['google', 'waze']);
  });
});

describe('buildMapDirectionTarget', () => {
  it('builds Google Maps turn-by-turn links per platform', () => {
    expect(buildMapDirectionTarget('google', destination, 'ios')).toEqual({
      appUrl: 'comgooglemaps://?daddr=14.5995,120.9842&directionsmode=driving',
      fallbackUrl:
        'https://www.google.com/maps/dir/?api=1&destination=14.5995,120.9842&travelmode=driving',
    });
    expect(buildMapDirectionTarget('google', destination, 'android')).toEqual({
      appUrl: 'google.navigation:q=14.5995,120.9842',
      fallbackUrl:
        'https://www.google.com/maps/dir/?api=1&destination=14.5995,120.9842&travelmode=driving',
    });
    expect(buildMapDirectionTarget('google', destination, 'web').appUrl).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=14.5995,120.9842&travelmode=driving',
    );
  });

  it('builds an Apple Maps directions link with an encoded label', () => {
    expect(buildMapDirectionTarget('apple', destination, 'ios')).toEqual({
      appUrl: 'http://maps.apple.com/?daddr=14.5995,120.9842&q=Cafe%20Luna&dirflg=d',
    });
  });

  it('builds Waze navigation links with a web fallback', () => {
    expect(buildMapDirectionTarget('waze', destination, 'android')).toEqual({
      appUrl: 'waze://?ll=14.5995,120.9842&navigate=yes',
      fallbackUrl: 'https://waze.com/ul?ll=14.5995,120.9842&navigate=yes',
    });
  });
});

describe('openMapApp', () => {
  it('opens the native scheme when the app is installed', async () => {
    await openMapApp('google', destination, messages, 'ios');

    expect(openURL).toHaveBeenCalledWith(
      'comgooglemaps://?daddr=14.5995,120.9842&directionsmode=driving',
    );
    expect(toastError).not.toHaveBeenCalled();
  });

  it('falls back to the https link when the native scheme cannot open', async () => {
    canOpenURL.mockResolvedValue(false);

    await openMapApp('waze', destination, messages, 'android');

    expect(openURL).toHaveBeenCalledWith(
      'https://waze.com/ul?ll=14.5995,120.9842&navigate=yes',
    );
    expect(toastError).not.toHaveBeenCalled();
  });

  it('toasts when the app has no fallback and is not installed', async () => {
    canOpenURL.mockResolvedValue(false);

    await openMapApp('apple', destination, messages, 'ios');

    expect(openURL).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(messages.unavailable, {
      title: messages.errorTitle,
    });
  });

  it('opens the native scheme when iOS canOpenURL rejects', async () => {
    canOpenURL.mockRejectedValue(new Error('missing scheme'));

    await openMapApp('waze', destination, messages, 'ios');

    expect(openURL).toHaveBeenCalledWith('waze://?ll=14.5995,120.9842&navigate=yes');
    expect(toastError).not.toHaveBeenCalled();
  });

  it('uses the https fallback when iOS rejects the check and the native open fails', async () => {
    canOpenURL.mockRejectedValue(new Error('missing scheme'));
    openURL.mockRejectedValueOnce(new Error('blocked'));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await openMapApp('google', destination, messages, 'ios');

    expect(openURL).toHaveBeenNthCalledWith(
      1,
      'comgooglemaps://?daddr=14.5995,120.9842&directionsmode=driving',
    );
    expect(openURL).toHaveBeenNthCalledWith(
      2,
      'https://www.google.com/maps/dir/?api=1&destination=14.5995,120.9842&travelmode=driving',
    );
    expect(toastError).not.toHaveBeenCalled();
  });

  it('toasts when the native open and the https fallback both fail', async () => {
    openURL.mockRejectedValue(new Error('blocked'));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await openMapApp('google', destination, messages, 'ios');

    expect(toastError).toHaveBeenCalledWith(messages.failedHint, {
      title: messages.failed,
    });
  });
});
