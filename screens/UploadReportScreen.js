import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../lib/supabase';

const CATEGORIES = [
  { value: 'vaccination', label: 'Vaccination', icon: 'medkit-outline' },
  { value: 'xray', label: 'X-Ray', icon: 'scan-outline' },
  { value: 'prescription', label: 'Prescription', icon: 'document-text-outline' },
  { value: 'lab', label: 'Lab Report', icon: 'flask-outline' },
  { value: 'other', label: 'Other', icon: 'folder-outline' },
];

export default function UploadReportScreen({ uploader, targetPatient, onClose }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('lab');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  async function pickFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      setFile(result.assets[0]);
    } catch (err) {
      Alert.alert('Error picking file', err.message);
    }
  }

  async function handleUpload() {
    if (!title.trim()) {
      Alert.alert('Missing title', 'Please give the report a name.');
      return;
    }
    if (!file) {
      Alert.alert('No file', 'Please pick a file to upload.');
      return;
    }
    if (!targetPatient || !uploader) {
      Alert.alert('Error', 'Missing patient or uploader info.');
      return;
    }

    setUploading(true);

    try {
      const base64 = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const arrayBuffer = decodeBase64(base64);

      const ext = file.name.split('.').pop();
      const filename = `${targetPatient.id}/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('reports')
        .upload(filename, arrayBuffer, {
          contentType: file.mimeType || 'application/octet-stream',
        });
      if (uploadError) throw uploadError;

      const fileType = file.mimeType?.includes('pdf') ? 'pdf' : 'image';
      const { error: dbError } = await supabase.from('reports').insert({
        patient_id: targetPatient.id,
        uploaded_by: uploader.id,
        title: title.trim(),
        category,
        file_url: filename,
        file_type: fileType,
        notes: notes.trim() || null,
      });
      if (dbError) throw dbError;

      setUploading(false);
      Alert.alert('Success!', 'Report uploaded.', [
        { text: 'OK', onPress: onClose },
      ]);
    } catch (err) {
      setUploading(false);
      Alert.alert('Upload failed', err.message);
    }
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#333" />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Upload Report</Text>
          {targetPatient && (
            <Text style={styles.headerSubtitle}>for {targetPatient.full_name}</Text>
          )}
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.label}>Report Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Blood Test - June 2026"
          placeholderTextColor="#aaa"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.value}
              style={[styles.catChip, category === cat.value && styles.catChipActive]}
              onPress={() => setCategory(cat.value)}
            >
              <Ionicons
                name={cat.icon}
                size={18}
                color={category === cat.value ? '#fff' : '#2563eb'}
              />
              <Text
                style={[styles.catText, category === cat.value && styles.catTextActive]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Notes (optional)</Text>
        <TextInput
          style={[styles.input, styles.notesInput]}
          placeholder="Any additional info..."
          placeholderTextColor="#aaa"
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <Text style={styles.label}>File</Text>
        <TouchableOpacity style={styles.filePickerButton} onPress={pickFile}>
          <Ionicons
            name={file ? 'checkmark-circle' : 'cloud-upload-outline'}
            size={24}
            color={file ? '#16a34a' : '#2563eb'}
          />
          <Text style={styles.filePickerText} numberOfLines={1}>
            {file ? file.name : 'Tap to pick a PDF or image'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.uploadButton, uploading && { opacity: 0.6 }]}
          onPress={handleUpload}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.uploadButtonText}>Upload Report</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function decodeBase64(base64) {
  const binaryString = globalThis.atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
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
  input: {
    borderWidth: 1, borderColor: '#ddd',
    borderRadius: 10, padding: 14, fontSize: 15,
  },
  notesInput: { height: 80, textAlignVertical: 'top' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 1, borderColor: '#2563eb',
    borderRadius: 24, gap: 6,
  },
  catChipActive: { backgroundColor: '#2563eb' },
  catText: { color: '#2563eb', fontWeight: '500' },
  catTextActive: { color: '#fff' },
  filePickerButton: {
    flexDirection: 'row', alignItems: 'center',
    padding: 16,
    borderWidth: 1, borderColor: '#ddd',
    borderRadius: 10, borderStyle: 'dashed', gap: 12,
  },
  filePickerText: { flex: 1, color: '#555', fontSize: 14 },
  uploadButton: {
    backgroundColor: '#2563eb',
    padding: 16, borderRadius: 10,
    alignItems: 'center', marginTop: 32,
  },
  uploadButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});