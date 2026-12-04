import React from 'react';
import { Text } from 'react-native';
import { Screen, Header, Card } from '../components';
import { useV2Theme } from '../design/ThemeProvider';

export function AboutScreen({ navigation }) {
  const { colors, typography, spacing } = useV2Theme();
  return (
    <Screen header={<Header title="About LifeLedger" onBack={navigation?.goBack} />}>
      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.sectionTitle, { color: colors.text }]}>LifeLedger HOA</Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Subdivision services for residents and security guards.
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>Android development build</Text>
      </Card>
    </Screen>
  );
}
