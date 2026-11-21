import { TruckVehicle, AddisLocation } from './types';
import { MOCK_TRUCKS, ADDIS_LOCATIONS } from './mock-data';
import { calculateDistanceKm } from './utils';

export interface TaraMatchResult {
  truck: TruckVehicle;
  distanceKm: number;
  estimatedMinutes: number;
  baseLoadingFee: number;
  distanceFee: number;
  totalFreightFee: number;
  isCapacitySufficient: boolean;
  score: number;
}

export function calculateFreightFee(truck: TruckVehicle, distanceKm: number): {
  baseLoadingFee: number;
  distanceFee: number;
  totalFreightFee: number;
} {
  const baseLoadingFee = truck.baseLoadingFee;
  const distanceFee = distanceKm * truck.ratePerKm;
  const totalFreightFee = parseFloat((baseLoadingFee + distanceFee).toFixed(2));
  return { baseLoadingFee, distanceFee, totalFreightFee };
}

export function matchNearestIsuzuTrucks(
  destLat: number,
  destLng: number,
  requiredWeightTons: number = 5.0,
  requiredVolumeM3: number = 6.0
): TaraMatchResult[] {
  const matches: TaraMatchResult[] = MOCK_TRUCKS.map((truck) => {
    const distanceKm = calculateDistanceKm(truck.currentLat, truck.currentLng, destLat, destLng);
    
    // Addis Ababa traffic speed estimation: ~18 km/h in urban peak
    const estimatedMinutes = Math.max(15, Math.round((distanceKm / 20) * 60 + 10));
    
    const { baseLoadingFee, distanceFee, totalFreightFee } = calculateFreightFee(truck, distanceKm);
    
    const isWeightOk = truck.capacityTons >= requiredWeightTons * 0.9;
    const isVolumeOk = truck.capacityVolumeM3 >= requiredVolumeM3 * 0.9;
    const isCapacitySufficient = isWeightOk && isVolumeOk;

    // Score combines proximity (lower is better), capacity fit, and driver rating
    let score = 100 - (distanceKm * 2) + (truck.driverRating * 10);
    if (!isCapacitySufficient) score -= 40;
    if (truck.status !== 'IDLE') score -= 50;

    return {
      truck,
      distanceKm,
      estimatedMinutes,
      baseLoadingFee,
      distanceFee,
      totalFreightFee,
      isCapacitySufficient,
      score: Math.max(0, Math.round(score))
    };
  });

  // Sort by highest score / nearest available
  return matches.sort((a, b) => b.score - a.score);
}

export function getLocationById(id: string): AddisLocation | undefined {
  return ADDIS_LOCATIONS.find((loc) => loc.id === id);
}
