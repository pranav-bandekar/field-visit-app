import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NoticeBanner } from '../components/NoticeBanner';
import { OutcomePicker } from '../components/OutcomePicker';
import { PrimaryButton } from '../components/PrimaryButton';
import { TextField } from '../components/TextField';
import { useVisits } from '../context/VisitsContext';
import { validateNewVisit } from '../services/validation';
import { colors } from '../theme/colors';
import type { FieldErrors, VisitOutcome } from '../types/visit';

interface AddVisitScreenProps {
  onCancel: () => void;
  onSaved: () => void;
}

export function AddVisitScreen({ onCancel, onSaved }: AddVisitScreenProps) {
  const { addVisit } = useVisits();
  const [shopName, setShopName] = useState('');
  const [outcome, setOutcome] = useState<VisitOutcome | null>(null);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const result = validateNewVisit({ shopName, outcome, note });
    if (!result.ok) {
      setErrors(result.errors);
      setFormError(null);
      return;
    }

    setSaving(true);
    setErrors({});
    setFormError(null);
    try {
      await addVisit(result.value);
      onSaved();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save this visit.');
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" disabled={saving} onPress={onCancel} style={styles.back}>
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>
        <Text style={styles.title}>Add visit</Text>
        <Text style={styles.subtitle}>Saved on this device first, then synced when you are online.</Text>

        {formError ? <NoticeBanner tone="error" message={formError} /> : null}

        <TextField
          label="Shop name"
          required
          value={shopName}
          onChangeText={setShopName}
          placeholder="North Market"
          error={errors.shopName}
          maxLength={120}
        />
        <OutcomePicker
          value={outcome}
          error={errors.outcome}
          onChange={(value) => {
            setOutcome(value);
            setErrors((current) => ({ ...current, outcome: undefined }));
          }}
        />
        <TextField
          label="Notes"
          value={note}
          onChangeText={setNote}
          placeholder="Optional details from the visit"
          error={errors.note}
          multiline
          maxLength={500}
        />
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton
          label={saving ? 'Saving…' : 'Save visit'}
          onPress={() => void handleSave()}
          disabled={saving}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: 16,
    padding: 20,
    paddingBottom: 24,
  },
  back: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backLabel: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
    marginTop: -8,
  },
  footer: {
    backgroundColor: colors.background,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    padding: 16,
  },
});
