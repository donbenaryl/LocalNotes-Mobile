import type {
  Location as GeoLocation,
  PickVideo,
} from '@/http/list-api/types';
import type { RNFile } from '@/http/types';

export type ShareOption = 'Public' | 'Friends' | 'Private' | 'Specific People';

export interface ListPickDraft {
  id: number;
  serverItemId?: string;
  linkedFromLibrary?: boolean;
  businessDisplayName?: string;
  existingImages?: { id: string; url: string }[];
  /** Saved video of the pick (display only; its thumbnail is shown in pick rows). */
  existingVideo?: PickVideo | null;
  business?: string;
  new_tags: string[];
  /** Full category objects (not just ids) so labels can be rendered without a catalog lookup. */
  categories?: ListFormCategory[];
  others_name?: string;
  description: string;
  unverified_business?: string;
  location?: GeoLocation;
  branch?: string;
  newFiles?: RNFile[];
  ownerPersonalityColor?: Record<string, number> | null;
  owner?: {
    id: string;
    name: string;
    profile_image: string | null;
  };
}

export interface ListFormCategory {
  id: string;
  name: string;
}

export interface ListFormData {
  name: string;
  location?: GeoLocation;
  categories: ListFormCategory[];
  items: ListPickDraft[];
  notes: string;
  others_name: string;
  shareOption: ShareOption;
  allowComments: boolean;
  allowShare: boolean;
  specificUsers: string[];
}
