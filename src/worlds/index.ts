import { WorldDistrictDefinition } from './types';
import { seoulCentralDistrict } from './seoulCentralDistrict';
import { myDemonDistrict } from './myDemonDistrict';
import { alchemyOfSoulsDistrict } from './alchemyOfSoulsDistrict';
import { goblinDistrict } from './goblinDistrict';

/**
 * Registre des quartiers K-drama composant la ville ouverte.
 * Pour ajouter un nouveau K-drama :
 * 1. Créez `src/worlds/monNouveauQuartier.ts` exportant un objet `WorldDistrictDefinition`.
 * 2. Positionnez-le en continuité d'une avenue ou d'un pont existant.
 * 3. Ajoutez-le simplement dans le tableau `DISTRICTS` ci-dessous.
 */
export const DISTRICTS: WorldDistrictDefinition[] = [
  seoulCentralDistrict,
  myDemonDistrict,
  alchemyOfSoulsDistrict,
  goblinDistrict,
];

export const DEFAULT_DISTRICT_ID = seoulCentralDistrict.id;

export function getDistrictById(id: string): WorldDistrictDefinition | undefined {
  return DISTRICTS.find((d) => d.id === id);
}
