import { Redirect } from 'expo-router';
import React from 'react';

/**
 * Messaging has been permanently removed in favor of direct
 * Reverse Car Requests & Dealer Quote Responses, plus Phone & WhatsApp.
 */
export default function DealerMessagesTabScreen() {
  return <Redirect href="/(dealer)/(tabs)/requests" />;
}
