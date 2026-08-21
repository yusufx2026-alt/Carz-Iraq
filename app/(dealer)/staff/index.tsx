import { Redirect } from 'expo-router';
import React from 'react';

/**
 * Staff management has been permanently removed from Carz Iraq to streamline
 * dealership operations directly to the verified showroom owner.
 */
export default function DealerStaffScreen() {
  return <Redirect href="/(dealer)/(tabs)/more" />;
}
