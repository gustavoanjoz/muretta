import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';

import { errorMessage } from '../../api/errors';
import { AppText } from '../../components/AppText';
import { BottomBar, ChoiceRow, FormSection, TextField } from '../../components/Form';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Touchable } from '../../components/Touchable';
import { ISSUE_KINDS, type IssueKind } from '../../state/delivery';
import { reportIssue, useOrders } from '../../state/orders';
import { snackbar } from '../../state/snackbar';
import { Spacing, useTheme } from '../../theme';

/** "Reportar problema": tipo, item (opcional) e descrição. */
export default function ReportIssueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const order = useOrders((s) => s.orders.find((o) => o.id === id));
  const [kind, setKind] = useState<IssueKind>('missing_item');
  const [productId, setProductId] = useState<string | undefined>();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsItem = kind === 'missing_item' || kind === 'wrong_item' || kind === 'damaged';

  const submit = async () => {
    if (!order) return;
    setSending(true);
    setError(null);
    try {
      await reportIssue(order.id, kind, needsItem ? productId : undefined, text.trim());
      snackbar.show('Problema enviado para a loja', { tone: 'success' });
      router.back();
    } catch (e) {
      setError(errorMessage(e, 'Tente de novo em instantes.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Stack.Screen
        options={{
          title: 'Reportar problema',
          headerLeft:
            process.env.EXPO_OS === 'ios'
              ? () => (
                  <Touchable onPress={() => router.back()} accessibilityRole="button" style={{ paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs }}>
                    <AppText tone="brand">Cancelar</AppText>
                  </Touchable>
                )
              : undefined,
        }}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: Spacing.md, gap: Spacing.lg }}>
        <FormSection title="O que aconteceu?">
          {ISSUE_KINDS.map((k, i) => (
            <ChoiceRow key={k.id} title={k.title} selected={kind === k.id} onPress={() => setKind(k.id)} separator={i < ISSUE_KINDS.length - 1} />
          ))}
        </FormSection>
        {needsItem && order ? (
          <FormSection title="Qual item?">
            <ChoiceRow title="Não sei / vários" selected={!productId} onPress={() => setProductId(undefined)} separator />
            {order.items.map((item, i) => (
              <ChoiceRow
                key={item.product.id}
                title={item.product.name}
                selected={productId === item.product.id}
                onPress={() => setProductId(item.product.id)}
                separator={i < order.items.length - 1}
              />
            ))}
          </FormSection>
        ) : null}
        <FormSection footer="Envio de foto chega quando o armazenamento de imagens estiver ligado.">
          <View style={{ padding: Spacing.sm }}>
            <TextField value={text} onChangeText={setText} placeholder="Conte o que houve (opcional)" multiline maxLength={500} style={{ minHeight: 96 }} />
          </View>
        </FormSection>
        {error ? <AppText tone="danger">{error}</AppText> : null}
      </ScrollView>
      <BottomBar>
        <PrimaryButton title="Enviar" onPress={submit} loading={sending} disabled={!order} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}
