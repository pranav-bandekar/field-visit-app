import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { OUTCOMES, type VisitOutcome } from '../types/visit';

interface OutcomePickerProps {
  value: VisitOutcome | null;
  onChange: (value: VisitOutcome) => void;
  error?: string;
}

export function OutcomePicker({ value, onChange, error }: OutcomePickerProps) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        Outcome<Text style={styles.required}> *</Text>
      </Text>
      <View style={styles.options}>
        {OUTCOMES.map((outcome) => {
          const selected = value === outcome.value;
          return (
            <Pressable
              key={outcome.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(outcome.value)}
              style={[styles.option, selected ? styles.optionSelected : null]}
            >
              <Text style={[styles.optionLabel, selected ? styles.optionLabelSelected : null]}>
                {outcome.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  required: {
    color: colors.dangerText,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  optionSelected: {
    backgroundColor: colors.syncedBackground,
    borderColor: colors.accent,
  },
  optionLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
  optionLabelSelected: {
    color: colors.accent,
    fontWeight: '700',
  },
  error: {
    color: colors.dangerText,
    fontSize: 13,
  },
});
