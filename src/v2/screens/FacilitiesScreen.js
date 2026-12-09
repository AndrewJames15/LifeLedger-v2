import { translate } from '../../language';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { facilityQuote, facilityRateUnit, formatPeso } from '../../hoa/residentPayments';
import { useFacilityCatalog } from '../services/facilityCatalog';
import { useV2Theme } from '../design/ThemeProvider';
import { Badge, Button, Card, EmptyState, ErrorState, Screen, Skeleton } from '../components';
import { GoogleMapsButton } from '../components/GoogleMapsButton';
import { googleMapsUrl } from '../services/googleMaps';

function FacilityImage({ uri, label, fit = 'cover', style }) {
  const { colors } = useV2Theme();
  const [image, setImage] = useState({ uri: null, status: 'loading' });
  const status = image.uri === uri ? image.status : 'loading';
  const drawable = uri && status !== 'failed';
  return <View style={[{ backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }, style]}>
    {drawable && status === 'loading' ? <ActivityIndicator color={colors.brand} accessibilityLabel={translate("Loading facility photo")}/> : null}
    {!drawable ? <Ionicons name="image-outline" size={32} color={colors.textSecondary} accessibilityLabel={translate("Facility photo unavailable")}/> : null}
    {drawable ? <Image key={uri} source={{ uri }} accessibilityLabel={label} resizeMode={fit}
      style={{ position: 'absolute', width: '100%', height: '100%' }}
      onLoad={() => setImage({ uri, status: 'ready' })} onError={() => setImage({ uri, status: 'failed' })}/> : null}
  </View>;
}

function Availability({ available }) {
  if (available === true) return <Badge tone="success" label={translate("Available Today")}/>;
  if (available === false) return <Badge tone="pending" label={translate("Unavailable Today")}/>;
  return <Badge label={translate("Check Reservation Calendar")}/>;
}

function FacilityCard({ facility, available, onPress }) {
  const { colors, spacing, radii, typography } = useV2Theme();
  return <Pressable accessibilityRole="button" accessibilityHint={translate("Opens the facility details")}
    onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <FacilityImage uri={facility.cover?.uri} label={facility.name} style={{ width: '100%', aspectRatio: 1.9,
        borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg }}/>
      <View style={{ gap: spacing.sm, padding: spacing.lg }}>
        <Text style={[typography.sectionTitle, { color: colors.text }]}>{facility.name}</Text>
        <Text numberOfLines={2} style={[typography.body, { color: colors.textSecondary }]}>
          {facility.short_description || facility.description || translate("Open for facility details.")}
        </Text>
        <Text style={[typography.label, { color: colors.text }]}>
          {formatPeso(facility.booking_fee)} per {facilityRateUnit(facility.rate_type)}
        </Text>
        <Availability available={available}/>
      </View>
    </Card>
  </Pressable>;
}

export function FacilitiesScreen({ header, navigation, subdivisionId }) {
  const { colors, radii, spacing, typography } = useV2Theme();
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const { facilities, available, loading, error, refresh } = useFacilityCatalog(subdivisionId);
  const search = query.trim().toLocaleLowerCase();
  const results = facilities.filter(facility =>
    [facility.name, facility.short_description, facility.description, facility.location]
      .some(value => value?.toLocaleLowerCase().includes(search)));
  async function reload() {
    setRefreshing(true);
    try { await refresh(); } finally { setRefreshing(false); }
  }

  return <Screen header={header} scroll={false} contentStyle={{ paddingTop: spacing.lg, gap: spacing.md }}>
    <View style={{ borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.surface,
      borderRadius: radii.md, paddingHorizontal: spacing.md, minHeight: 48, justifyContent: 'center' }}>
      <TextInput accessibilityLabel={translate("Search facilities")} value={query} onChangeText={setQuery}
        placeholder={translate("Find a facility")} placeholderTextColor={colors.textSecondary} returnKeyType="search"
        style={[typography.body, { color: colors.text }]}/>
    </View>
    {error ? <ErrorState message={error} onRetry={reload}/> : loading ? <Skeleton label={translate("Loading facilities…")}/> :
      <FlatList data={results} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled"
        onRefresh={reload} refreshing={refreshing} contentContainerStyle={{ paddingBottom: spacing.xl }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }}/>}
        renderItem={({ item }) => <FacilityCard facility={item} available={available[item.id]}
          onPress={() => navigation.push('HOAService', { section: 'facilityDetails', facilityId: item.id })}/>}
        ListEmptyComponent={search && facilities.length
          ? <EmptyState title={translate("No matching facilities")} description="Try a different name or location." icon="search-outline"/>
          : <EmptyState title={translate("No facilities yet")} description="Community facilities will appear here once the HOA publishes them." icon="business-outline"/>}/>}
  </Screen>;
}

function FacilityGallery({ facility }) {
  const { colors, spacing, radii, typography } = useV2Theme();
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const [fullPhotoId, setFullPhotoId] = useState(null);
  const photos = facility.photos;
  const fullPhoto = photos.find(photo => photo.id === fullPhotoId);
  const selectedPage = Math.max(0, Math.min(page, photos.length - 1));

  if (!photos.length) return <FacilityImage label={facility.name} style={{ width: '100%', aspectRatio: 1.9, borderRadius: radii.lg }}/>;

  return <View style={{ gap: spacing.sm }} onLayout={event => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth !== width) { setWidth(nextWidth); setPage(0); }
  }}>
    <View style={{ aspectRatio: 1.9, backgroundColor: colors.surfaceAlt, borderRadius: radii.lg, overflow: 'hidden' }}>
      {width > 0 ? <ScrollView key={width} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={event => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}>
        {photos.map((photo, index) =>
          <Pressable key={photo.id} accessibilityRole="button" accessibilityLabel={'Open photo ' + (index + 1) + ' of ' + photos.length}
            onPress={() => setFullPhotoId(photo.id)} style={{ width }}>
            <FacilityImage uri={photo.uri} label={facility.name + ' photo ' + (index + 1)} style={{ flex: 1 }}/>
          </Pressable>)}
      </ScrollView> : null}
    </View>
    {photos.length > 1 ? <View accessible accessibilityLabel={'Photo ' + (selectedPage + 1) + ' of ' + photos.length}
      style={{ flexDirection: 'row', justifyContent: 'center', paddingVertical: spacing.xs, gap: spacing.sm }}>
      {photos.map((photo, index) => <View key={photo.id} style={{ width: spacing.sm, height: spacing.sm,
        borderRadius: radii.pill, backgroundColor: index === selectedPage ? colors.brand : colors.border }}/>)}
    </View> : null}
    <Modal visible={Boolean(fullPhoto)} animationType="fade" onRequestClose={() => setFullPhotoId(null)}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg, gap: spacing.md }}>
        <Text style={[typography.sectionTitle, { color: colors.text }]}>{facility.name}</Text>
        {fullPhoto ? <FacilityImage uri={fullPhoto.uri} label={facility.name} fit="contain" style={{ flex: 1 }}/> : null}
        <Button title={translate("Close Photo")} variant="secondary" onPress={() => setFullPhotoId(null)}/>
      </SafeAreaView>
    </Modal>
  </View>;
}

function FacilityFact({ label, value }) {
  const { colors, spacing, typography } = useV2Theme();
  return <View style={{ gap: spacing.xs }}>
    <Text style={[typography.label, { color: colors.text }]}>{label}</Text>
    <Text style={[typography.body, { color: colors.textSecondary }]}>{value || translate("Ask the HOA office.")}</Text>
  </View>;
}

export function FacilityDetailsScreen({ header, navigation, subdivisionId, facilityId }) {
  const { colors, spacing, typography } = useV2Theme();
  const { facilities, available, loading, error, refresh } = useFacilityCatalog(subdivisionId, facilityId);
  const facility = facilities[0];
  if (loading) return <Screen header={header}><Skeleton label={translate("Loading facility…")}/></Screen>;
  if (error) return <Screen header={header} onRefresh={refresh}><ErrorState message={error} onRetry={refresh}/></Screen>;
  if (!facilityId || !facility) return <Screen header={header} onRefresh={refresh}>
    <EmptyState title={translate("Facility unavailable")} description="This facility is no longer listed. Go back to browse available facilities."/>
  </Screen>;

  const unit = facilityRateUnit(facility.rate_type);
  const quote = facilityQuote(facility.booking_fee, facility.reservation_fee_percent, facility.rate_type);
  const legacyLink = googleMapsUrl(facility.location);
  const mapUrl = googleMapsUrl(facility.google_maps_url) || legacyLink;
  const writtenLocation = legacyLink ? null : facility.location;
  return <Screen header={header} onRefresh={refresh}>
    <FacilityGallery key={facility.id} facility={facility}/>
    <Card style={{ gap: spacing.md }}>
      <Text accessibilityRole="header" style={[typography.sectionTitle, { color: colors.text }]}>{facility.name}</Text>
      <Availability available={available[facility.id]}/>
      <Text style={[typography.body, { color: colors.textSecondary }]}>
        {facility.description || facility.short_description || 'Contact the HOA office for more information about this facility.'}
      </Text>
      <FacilityFact label={translate("Rental Rate")} value={formatPeso(facility.booking_fee) + ' per ' + unit}/>
      <FacilityFact label={'Reservation Fee (' + Number(facility.reservation_fee_percent) + '%)'}
        value={formatPeso(quote.fee) + ' per ' + unit}/>
      <Text style={[typography.caption, { color: colors.textSecondary }]}>
        You can review the final amount before sending a reservation.
      </Text>
    </Card>
    <Card style={{ gap: spacing.md }}>
      <FacilityFact label={translate("Maximum Guests")} value={facility.capacity ? String(facility.capacity) : null}/>
      <FacilityFact label={translate("Operating Hours")} value={facility.operating_hours}/>
      {writtenLocation || !mapUrl ? <FacilityFact label={translate("Location")} value={writtenLocation}/> : null}
      <GoogleMapsButton url={mapUrl}/>
      <FacilityFact label={translate("Amenities Included")} value={facility.amenities}/>
      <FacilityFact label={translate("Rules and Guidelines")} value={facility.rules}/>
      <FacilityFact label={translate("Contact")} value={facility.contact}/>
    </Card>
    <Button title={translate("Reserve This Facility")} onPress={() =>
      navigation.push('HOAService', { section: 'bookings', facilityId: facility.id })}/>
  </Screen>;
}
