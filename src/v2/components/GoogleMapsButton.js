import React from 'react';
import { Alert, Linking } from 'react-native';
import { googleMapsUrl } from '../services/googleMaps';
import { Button } from './Button';

export function GoogleMapsButton({ url }) {
  const href = googleMapsUrl(url);
  if (!href) return null;
  return <Button title="Open in Google Maps" variant="secondary" onPress={() => {
    Linking.openURL(href).catch(() => Alert.alert('Map unavailable', 'Try opening the location again.'));
  }}/>;
}
