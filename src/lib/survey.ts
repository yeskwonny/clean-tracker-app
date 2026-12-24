// Onboarding survey: answer shape, choices and how answers become rooms.
// Keys and values must match docs/catalog.md, since catalog_items.conditions refer to them.

export type Space = 'living_room' | 'laundry' | 'balcony';
export type Household = '1' | '2' | '3-4' | '5+';
export type Pet = 'none' | 'dog' | 'cat' | 'other';
export type Cooking = 'rarely' | 'sometimes' | 'most_days';
export type Appliance =
  | 'water_filter_pitcher'
  | 'fridge_water_filter'
  | 'water_purifier'
  | 'dishwasher'
  | 'range_hood'
  | 'kettle'
  | 'coffee_machine'
  | 'washing_machine'
  | 'dryer'
  | 'air_conditioner'
  | 'air_purifier'
  | 'humidifier'
  | 'dehumidifier'
  | 'robot_vacuum';

export type SurveyAnswers = {
  bedrooms: number;
  bathrooms: number;
  spaces: Space[];
  household: Household | null;
  pets: Pet[];
  has: Appliance[];
  allergies: boolean | null;
  cooking: Cooking | null;
};

export const BEDROOMS = { min: 0, max: 6 } as const;
export const BATHROOMS = { min: 1, max: 4 } as const;

export const initialAnswers: SurveyAnswers = {
  bedrooms: 1,
  bathrooms: 1,
  spaces: [],
  household: null,
  pets: [],
  has: [],
  allergies: null,
  cooking: null,
};

export type Option<T> = { value: T; label: string };

export const SPACE_OPTIONS: Option<Space>[] = [
  { value: 'living_room', label: 'Living room' },
  { value: 'laundry', label: 'Laundry room' },
  { value: 'balcony', label: 'Balcony' },
];

export const HOUSEHOLD_OPTIONS: Option<Household>[] = [
  { value: '1', label: 'Just me' },
  { value: '2', label: '2' },
  { value: '3-4', label: '3 to 4' },
  { value: '5+', label: '5 or more' },
];

export const PET_OPTIONS: Option<Pet>[] = [
  { value: 'none', label: 'No pets' },
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'other', label: 'Other' },
];

export const KITCHEN_APPLIANCES: Option<Appliance>[] = [
  { value: 'water_filter_pitcher', label: 'Filter pitcher' },
  { value: 'fridge_water_filter', label: 'Fridge water filter' },
  { value: 'water_purifier', label: 'Water purifier' },
  { value: 'dishwasher', label: 'Dishwasher' },
  { value: 'range_hood', label: 'Range hood' },
  { value: 'kettle', label: 'Kettle' },
  { value: 'coffee_machine', label: 'Coffee machine' },
];

export const HOME_APPLIANCES: Option<Appliance>[] = [
  { value: 'washing_machine', label: 'Washing machine' },
  { value: 'dryer', label: 'Dryer' },
  { value: 'air_conditioner', label: 'Air conditioner' },
  { value: 'air_purifier', label: 'Air purifier' },
  { value: 'humidifier', label: 'Humidifier' },
  { value: 'dehumidifier', label: 'Dehumidifier' },
  { value: 'robot_vacuum', label: 'Robot vacuum' },
];

export const ALLERGY_OPTIONS: Option<boolean>[] = [
  { value: true, label: 'Yes' },
  { value: false, label: 'No' },
];

export const COOKING_OPTIONS: Option<Cooking>[] = [
  { value: 'rarely', label: 'Rarely' },
  { value: 'sometimes', label: 'Sometimes' },
  { value: 'most_days', label: 'Most days' },
];

// "No pets" can't be combined with a pet, and picking a pet clears "No pets".
export function togglePet(current: Pet[], pet: Pet): Pet[] {
  if (current.includes(pet)) return current.filter((p) => p !== pet);
  if (pet === 'none') return ['none'];
  return [...current.filter((p) => p !== 'none'), pet];
}

export function toggle<T>(current: T[], value: T): T[] {
  return current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
}

export type RoomType =
  | 'kitchen'
  | 'bathroom'
  | 'bedroom'
  | 'living_room'
  | 'laundry'
  | 'balcony'
  | 'whole_home';

export type NewRoom = { type: RoomType; label: string; sort_order: number };

function numbered(base: string, count: number): string[] {
  if (count <= 1) return [base];
  return Array.from({ length: count }, (_, i) => `${base} ${i + 1}`);
}

// Map order: kitchen first, "Whole home" always last.
// A studio (0 bedrooms) still gets one bedroom, as docs/catalog.md says.
export function buildRooms(a: SurveyAnswers): NewRoom[] {
  const rooms: Omit<NewRoom, 'sort_order'>[] = [{ type: 'kitchen', label: 'Kitchen' }];
  if (a.spaces.includes('living_room')) rooms.push({ type: 'living_room', label: 'Living room' });
  for (const label of numbered('Bedroom', Math.max(1, a.bedrooms))) {
    rooms.push({ type: 'bedroom', label });
  }
  for (const label of numbered('Bathroom', a.bathrooms)) {
    rooms.push({ type: 'bathroom', label });
  }
  if (a.spaces.includes('laundry')) rooms.push({ type: 'laundry', label: 'Laundry room' });
  if (a.spaces.includes('balcony')) rooms.push({ type: 'balcony', label: 'Balcony' });
  rooms.push({ type: 'whole_home', label: 'Whole home' });
  return rooms.map((r, i) => ({ ...r, sort_order: i }));
}
