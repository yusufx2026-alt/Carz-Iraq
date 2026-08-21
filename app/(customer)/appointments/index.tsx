import { Redirect } from 'expo-router';
import React from 'react';

/**
 * Appointments have been permanently removed from Carz Iraq in favor of
 * direct customer <-> dealer chat negotiation and reverse car requests.
 */
export default function CustomerAppointmentsScreen() {
  return <Redirect href="/(customer)/(tabs)/requests" />;
}
