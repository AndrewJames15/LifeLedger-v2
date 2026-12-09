import { translate } from '../../language';
import React from 'react';
import { Text } from 'react-native';
import { Screen, Header, Card } from '../components';
import { useV2Theme } from '../design/ThemeProvider';
import { COMMUNITY_NAME } from '../../hoa/community';

export function AboutScreen({ navigation }) {
  const { colors, typography, spacing } = useV2Theme();
  return (
    <Screen header={<Header title={translate("About LifeLedger")} onBack={navigation?.goBack} />}>
      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.sectionTitle, { color: colors.text }]}>LifeLedger HOA</Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          LifeLedger connects residents and security guards with HOA services for {COMMUNITY_NAME}.
        </Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Read announcements and notifications, request HOA documents, reserve facilities, and arrange a shuttle pickup.
        </Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Issue visitor passes, request delivery and construction gate passes, register vehicles for stickers, and review HOA charges, payments, and receipts.
        </Text>
      </Card>
    </Screen>
  );
}
