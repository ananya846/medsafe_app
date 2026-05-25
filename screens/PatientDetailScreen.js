import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../lib/supabase';
import UploadReportScreen from './UploadReportScreen';
import WritePrescriptionScreen from './WritePrescriptionScreen';
export default function PatientDetailScreen({ patient, currentUser, onBack }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [showPrescription, setShowPrescription] = useState(false);

  const canUpload = currentUser.role === 'hospital';
  const canWritePrescription = currentUser.role === 'doctor';

  useEffect(() => {
    fetchReports();
  }, []);

  async function fetchReports() {
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .eq('patient_id', patient.id)
      .order('created_at', { ascending: false });

    if (error) console.log('Error fetching reports:', error.message);
    else setReports(data || []);
    setLoading(false);
    setRefreshing(false);
  }

  function onRefresh() {
    setRefreshing(true);
    fetchReports();
  }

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

  function getCategoryIcon(category) {
    switch (category) {
      case 'vaccination': return 'medkit-outline';
      case 'xray': return 'scan-outline';
      case 'prescription': return 'document-text-outline';
      case 'lab': return 'flask-outline';
      default: return 'folder-outline';
    }
  }

  function formatDate(dateString) {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  }

  function renderReport({ item }) {
    return (
      <TouchableOpacity
        style={styles.reportCard}
        onPress={() => openFile(item.file_url)}
      >
        <View style={styles.iconCircle}>
          <Ionicons name={getCategoryIcon(item.category)} size={22} color="#2563eb" />
        </View>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.reportMeta}>
            {item.category} • {formatDate(item.created_at)}
          </Text>
        </View>
        <Ionicons name="open-outline" size={20} color="#2563eb" />
      </TouchableOpacity>
    );
  }

  if (showUpload) {
    return (
      <UploadReportScreen
        uploader={currentUser}
        targetPatient={patient}
        onClose={() => {
          setShowUpload(false);
          fetchReports();
        }}
      />
    );
  }
if (showPrescription) {
  return (
    <WritePrescriptionScreen
      doctor={currentUser}
      targetPatient={patient}
      onClose={() => {
        setShowPrescription(false);
        fetchReports();
      }}
    />
  );
}
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Patient Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.patientCard}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {patient.full_name?.charAt(0).toUpperCase() || 'P'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.patientName}>{patient.full_name}</Text>
          {patient.phone && <Text style={styles.patientMeta}>📞 {patient.phone}</Text>}
          {patient.date_of_birth && (
            <Text style={styles.patientMeta}>🎂 {formatDate(patient.date_of_birth)}</Text>
          )}
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Reports ({reports.length})</Text>
        {canUpload && (
  <TouchableOpacity
    style={styles.uploadButton}
    onPress={() => setShowUpload(true)}
  >
    <Ionicons name="add" size={18} color="#fff" />
    <Text style={styles.uploadButtonText}>Upload</Text>
  </TouchableOpacity>
)}
{canWritePrescription && (
  <TouchableOpacity
    style={[styles.uploadButton, { backgroundColor: '#16a34a' }]}
    onPress={() => setShowPrescription(true)}
  >
    <Ionicons name="create" size={18} color="#fff" />
    <Text style={styles.uploadButtonText}>Prescribe</Text>
  </TouchableOpacity>
)}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          renderItem={renderReport}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="folder-open-outline" size={48} color="#ccc" />
              <Text style={styles.emptyText}>No reports for this patient yet</Text>
            </View>
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={reports.length === 0 ? styles.flexCenter : null}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backButton: {
    width: 40, height: 40,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  avatarCircle: {
    width: 56, height: 56,
    borderRadius: 28,
    backgroundColor: '#9333ea',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 16,
  },
  avatarText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  patientName: { fontSize: 18, fontWeight: 'bold', color: '#111' },
  patientMeta: { fontSize: 13, color: '#666', marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#9333ea',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  uploadButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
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
    width: 40, height: 40,
    borderRadius: 20,
    backgroundColor: '#dbeafe',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  reportInfo: { flex: 1 },
  reportTitle: { fontSize: 15, fontWeight: '600', color: '#111' },
  reportMeta: {
    fontSize: 12, color: '#666', marginTop: 2,
    textTransform: 'capitalize',
  },
  emptyBox: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, color: '#888', marginTop: 12 },
  flexCenter: { flexGrow: 1, justifyContent: 'center' },
});