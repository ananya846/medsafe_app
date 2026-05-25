// React hooks for state and side effects.
import { useEffect, useState } from 'react';

// React Native UI components used to build the screen.
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';

// Ionicons provides icon graphics for buttons and list items.
import { Ionicons } from '@expo/vector-icons';

// Opens links in the device web browser.
import * as WebBrowser from 'expo-web-browser';

// Supabase client used for database and auth operations.
import { supabase } from '../lib/supabase';

// The patient dashboard screen receives a `profile` prop from the parent.
export default function PatientDashboard({ profile }) {
  // List of report items fetched from the backend.
  const [reports, setReports] = useState([]);

  //const [state, setState] = useState(initialValue);
  /*state → current value
setState → function to update it
initialValue → starting value*/

  // List of prescriptions that are not attached to any report.
  const [standalonePrescriptions, setStandalonePrescriptions] = useState([]);

  // Whether the screen is loading data for the first time.
  const [loading, setLoading] = useState(true);

  // Whether pull-to-refresh is currently active.
  const [refreshing, setRefreshing] = useState(false);

  // The prescription currently selected to show in the modal.
  const [selectedPrescription, setSelectedPrescription] = useState(null);

  // Run this once when the screen first appears.
  useEffect(() => {
    fetchAll();
  }, []);

  // Load both reports and independent prescriptions together.
  async function fetchAll() {
    await Promise.all([fetchReports(), fetchStandalonePrescriptions()]);
    setLoading(false); // stop initial loading state.
    setRefreshing(false); // stop refresh state if user pulled to refresh.
  }

  // Fetch the reports table and include linked prescriptions and doctor info.
  async function fetchReports() {
    const { data, error } = await supabase
      .from('reports')
      .select(`
        *,
        prescriptions (
          id, diagnosis, medications, instructions, created_at,
          doctor:profiles!prescriptions_doctor_id_fkey ( full_name )
        )
      `)
      .eq('patient_id', profile.id)
      .order('created_at', { ascending: false });

    if (error) console.log('Error fetching reports:', error.message);
    else setReports(data || []); // store reports or empty list if no data.
  }

  // Fetch prescriptions that are not attached to any report.
  async function fetchStandalonePrescriptions() {
    const { data, error } = await supabase
      .from('prescriptions')
      .select(`
        *,
        doctor:profiles!prescriptions_doctor_id_fkey ( full_name )
      `)
      .eq('patient_id', profile.id)
      .is('report_id', null)
      .order('created_at', { ascending: false });

    if (error) console.log('Error fetching prescriptions:', error.message);
    else setStandalonePrescriptions(data || []); // store prescriptions or empty list.
  }

  // Called when user pulls down to refresh the screen.
  function onRefresh() {
    setRefreshing(true);
    fetchAll();
  }

  // Log the user out of Supabase auth.
  async function handleLogout() {
    await supabase.auth.signOut();
  }

  // Open a report file in the browser using a temporary signed URL.
  async function openFile(filePath) {
    try {
      const { data, error } = await supabase.storage
        .from('reports')
        .createSignedUrl(filePath, 3600);

      if (error) throw error;
      await WebBrowser.openBrowserAsync(data.signedUrl);
    } catch (err) {
      Alert.alert('Could not open file', err.message);
    }
  }

  // Choose an icon based on the report category string.
  function getCategoryIcon(category) {
    switch (category) {
      case 'vaccination':
        return 'medkit-outline';
      case 'xray':
        return 'scan-outline';
      case 'prescription':
        return 'document-text-outline';
      case 'lab':
        return 'flask-outline';
      default:
        return 'folder-outline';
    }
  }

  // Format the date string into a readable local date string.
  function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  // Render a single report card in the report list.
  function renderReport({ item }) {
    const hasPrescription = item.prescriptions && item.prescriptions.length > 0;

    return (
      <View style={styles.reportCard}>
        <View style={styles.iconCircle}>
          <Ionicons name={getCategoryIcon(item.category)} size={22} color="#2563eb" />
        </View>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.reportMeta}>
            {item.category} • {formatDate(item.created_at)}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => openFile(item.file_url)}
        >
          <Ionicons name="document-outline" size={22} color="#2563eb" />
        </TouchableOpacity>
        {hasPrescription && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setSelectedPrescription(item.prescriptions[0])}
          >
            <Ionicons name="create-outline" size={22} color="#16a34a" />
          </TouchableOpacity>
        )}
      </View>
    );
  }

  // Render a row for a prescription that is not tied to a report.
  function renderStandalonePrescription({ item }) {
    return (
      <TouchableOpacity
        style={styles.reportCard}
        onPress={() => setSelectedPrescription(item)}
      >
        <View style={[styles.iconCircle, { backgroundColor: '#dcfce7' }]}>
          <Ionicons name="create-outline" size={22} color="#16a34a" />
        </View>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle} numberOfLines={1}>
            {item.diagnosis || 'General consultation'}
          </Text>
          <Text style={styles.reportMeta}>
            Dr. {item.doctor?.full_name || 'Unknown'} • {formatDate(item.created_at)}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#999" />
      </TouchableOpacity>
    );
  }

  // While the screen is loading, show a full-screen spinner.
  if (loading) {
    return (
      <View style={styles.centerLoader}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  // Main UI after loading is complete.
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.hello}>Hello,</Text>
          <Text style={styles.name}>{profile?.full_name || 'Patient'}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={22} color="#dc2626" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Reports section */}
        <Text style={styles.sectionTitle}>My Reports</Text>
        {reports.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="folder-open-outline" size={48} color="#ccc" />
            <Text style={styles.emptyText}>No reports yet</Text>
            <Text style={styles.emptySubtext}>
              Reports uploaded by your hospital will appear here
            </Text>
          </View>
        ) : (
          reports.map((item) => (
            <View key={item.id}>{renderReport({ item })}</View>
          ))
        )}

        {/* Standalone prescriptions section */}
        {standalonePrescriptions.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
              Other Prescriptions
            </Text>
            {standalonePrescriptions.map((item) => (
              <View key={item.id}>{renderStandalonePrescription({ item })}</View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Prescription detail modal */}
      <Modal
        visible={!!selectedPrescription}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedPrescription(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Prescription</Text>
              <TouchableOpacity onPress={() => setSelectedPrescription(null)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 400 }}>
              {selectedPrescription?.doctor?.full_name && (
                <View style={styles.modalField}>
                  <Text style={styles.modalLabel}>Doctor</Text>
                  <Text style={styles.modalValue}>
                    Dr. {selectedPrescription.doctor.full_name}
                  </Text>
                </View>
              )}

              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Date</Text>
                <Text style={styles.modalValue}>
                  {formatDate(selectedPrescription?.created_at)}
                </Text>
              </View>

              {selectedPrescription?.diagnosis && (
                <View style={styles.modalField}>
                  <Text style={styles.modalLabel}>Diagnosis</Text>
                  <Text style={styles.modalValue}>{selectedPrescription.diagnosis}</Text>
                </View>
              )}

              {selectedPrescription?.medications && (
                <View style={styles.modalField}>
                  <Text style={styles.modalLabel}>Medications</Text>
                  <Text style={styles.modalValue}>{selectedPrescription.medications}</Text>
                </View>
              )}

              {selectedPrescription?.instructions && (
                <View style={styles.modalField}>
                  <Text style={styles.modalLabel}>Instructions</Text>
                  <Text style={styles.modalValue}>{selectedPrescription.instructions}</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Visual styles used throughout the dashboard screen.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  centerLoader: {
    flex: 1,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  hello: {
    fontSize: 14,
    color: '#666',
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  logoutButton: {
    padding: 10,
    backgroundColor: '#fee2e2',
    borderRadius: 24,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  reportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  reportInfo: {
    flex: 1,
  },
  reportTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111',
  },
  reportMeta: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
    textTransform: 'capitalize',
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },

  // Styles below are used for label/value pairs inside the modal.
  modalField: {
    marginBottom: 14,
  },
  modalLabel: {
    fontSize: 12,
    color: '#888',
    textTransform: 'uppercase',
    fontWeight: '600',
    marginBottom: 4,
  },
  modalValue: {
    fontSize: 15,
    color: '#222',
    lineHeight: 22,
  },
});