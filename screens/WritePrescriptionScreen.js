import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';

export default function WritePrescriptionScreen({ doctor, targetPatient, onClose }) {
  const [diagnosis, setDiagnosis] = useState('');
  const [medications, setMedications] = useState('');
  const [instructions, setInstructions] = useState('');
  const [linkedReportId, setLinkedReportId] = useState(null);
  const [reports, setReports] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loadingReports, setLoadingReports] = useState(true);

  useEffect(() => {
    fetchPatientReports();
  }, []);

  async function fetchPatientReports() {
    const { data, error } = await supabase
      .from('reports')
      .select('id, title, category, created_at')
      .eq('patient_id', targetPatient.id)
      .order('created_at', { ascending: false });

    if (!error && data) setReports(data);
    setLoadingReports(false);
  }

  async function handleSave() {
    if (!diagnosis.trim() && !medications.trim() && !instructions.trim()) {
      Alert.alert('Empty prescription', 'Please fill in at least one field.');
      return;
    }

    setSaving(true);

    const { error } = await supabase.from('prescriptions').insert({
      patient_id: targetPatient.id,
      doctor_id: doctor.id,
      report_id: linkedReportId,
      diagnosis: diagnosis.trim() || null,
      medications: medications.trim() || null,
      instructions: instructions.trim() || null,
    });

    setSaving(false);

    if (error) {
      Alert.alert('Save failed', error.message);
      return;
    }

    Alert.alert('Prescription saved!', 'The patient will be able to view it.', [
      { text: 'OK', onPress: onClose },
    ]);
  }

  function formatDate(dateString) {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#333" />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Write Prescription</Text>
          <Text style={styles.headerSubtitle}>for {targetPatient.full_name}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Diagnosis */}
        <Text style={styles.label}>Diagnosis</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="e.g. Mild bronchitis"
          placeholderTextColor="#aaa"
          value={diagnosis}
          onChangeText={setDiagnosis}
          multiline
        />

        {/* Medications */}
        <Text style={styles.label}>Medications</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="e.g. Amoxicillin 500mg, 3 times daily for 5 days"
          placeholderTextColor="#aaa"
          value={medications}
          onChangeText={setMedications}
          multiline
        />

        {/* Instructions */}
        <Text style={styles.label}>Instructions</Text>
        <TextInput
          style={[styles.input, styles.multiline, { height: 100 }]}
          placeholder="e.g. Take after meals. Rest for 3 days. Return if fever persists."
          placeholderTextColor="#aaa"
          value={instructions}
          onChangeText={setInstructions}
          multiline
        />

        {/* Link to report (optional) */}
        <Text style={styles.label}>Link to a Report (optional)</Text>
        <Text style={styles.helperText}>
          If this prescription is based on a specific report, link it so the patient sees them together.
        </Text>

        {loadingReports ? (
          <ActivityIndicator color="#16a34a" style={{ marginTop: 12 }} />
        ) : (
          <View style={styles.reportOptions}>
            <TouchableOpacity
              style={[styles.reportChip, linkedReportId === null && styles.reportChipActive]}
              onPress={() => setLinkedReportId(null)}
            >
              <Text
                style={[
                  styles.reportChipText,
                  linkedReportId === null && styles.reportChipTextActive,
                ]}
              >
                None (general)
              </Text>
            </TouchableOpacity>

            {reports.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[
                  styles.reportChip,
                  linkedReportId === r.id && styles.reportChipActive,
                ]}
                onPress={() => setLinkedReportId(r.id)}
              >
                <Text
                  style={[
                    styles.reportChipText,
                    linkedReportId === r.id && styles.reportChipTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {r.title} • {formatDate(r.created_at)}
                </Text>
              </TouchableOpacity>
            ))}

            {reports.length === 0 && (
              <Text style={styles.noReportsText}>
                This patient has no reports to link to yet.
              </Text>
            )}
          </View>
        )}

        {/* Save button */}
        <TouchableOpacity
          style={[styles.saveButton, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>Save Prescription</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 60 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  closeButton: {
    width: 40, height: 40,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  headerSubtitle: { fontSize: 13, color: '#666', marginTop: 2 },
  scroll: { padding: 20, paddingBottom: 60 },
  label: {
    fontSize: 14, fontWeight: '600', color: '#444',
    marginBottom: 8, marginTop: 16,
  },
  helperText: {
    fontSize: 12, color: '#888', marginBottom: 10, marginTop: -4,
  },
  input: {
    borderWidth: 1, borderColor: '#ddd',
    borderRadius: 10, padding: 14, fontSize: 15,
  },
  multiline: { height: 70, textAlignVertical: 'top' },
  reportOptions: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
  },
  reportChip: {
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: '#16a34a',
    borderRadius: 20,
    maxWidth: '100%',
  },
  reportChipActive: { backgroundColor: '#16a34a' },
  reportChipText: { color: '#16a34a', fontWeight: '500', fontSize: 13 },
  reportChipTextActive: { color: '#fff' },
  noReportsText: {
    fontSize: 13, color: '#888', fontStyle: 'italic',
    marginTop: 6,
  },
  saveButton: {
    backgroundColor: '#16a34a',
    padding: 16, borderRadius: 10,
    alignItems: 'center', marginTop: 32,
  },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});