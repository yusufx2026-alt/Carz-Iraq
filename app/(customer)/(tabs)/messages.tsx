import { Redirect } from 'expo-router';
import React from 'react';

/**
 * Messaging has been permanently removed in favor of direct
 * Reverse Car Requests & Dealer Quote Responses, plus Phone & WhatsApp.
 */
export default function CustomerMessagesTabScreen() {
  return <Redirect href="/(customer)/(tabs)/requests" />;
}
