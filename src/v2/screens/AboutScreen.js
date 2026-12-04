import React from 'react';
import { Text } from 'react-native';
import { Screen, Header, Card } from '../components';
import { useV2Theme } from '../design/ThemeProvider';
import { COMMUNITY_NAME } from '../../hoa/community';

export function AboutScreen({ navigation }) {
  const { colors, typography, spacing } = useV2Theme();
  return (
    <Screen header={<Header title="About LifeLedger" onBack={navigation?.goBack} />}>
      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.sectionTitle, { color: colors.text }]}>LifeLedger HOA</Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Services for residents and security guards of {COMMUNITY_NAME}.
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>Android development build</Text>
      </Card>
    </Screen>
  );
}
