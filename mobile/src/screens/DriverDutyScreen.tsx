import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';

/**
 * Driver shift control screen with pre-permission background location disclosure.
 */
export function DriverDutyScreen({
  registrationNumber = 'UP-80-GY-1042',
  pendingSyncCount = 0,
  onStartDuty,
  onStopDuty,
}: {
  registrationNumber?: string;
  pendingSyncCount?: number;
  onStartDuty: () => Promise<void>;
  onStopDuty: () => Promise<void>;
}) {
  const [onDuty, setOnDuty] = useState(false);
  const [showDisclosure, setShowDisclosure] = useState(false);

  const handleToggleDuty = async () => {
    if (!onDuty) {
      // Show prominent disclosure required by Google Play before starting background GPS
      setShowDisclosure(true);
      return;
    }
    await onStopDuty();
    setOnDuty(false);
  };

  const handleAcceptDisclosure = async () => {
    setShowDisclosure(false);
    await onStartDuty();
    setOnDuty(true);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>GarunYaan Beacon</Text>
      <Text style={styles.vehicle}>{registrationNumber}</Text>

      <View style={styles.card}>
        <Text style={styles.statusLabel}>
          Status: {onDuty ? 'ON DUTY (Live GPS Active)' : 'OFF DUTY (Tracking Paused)'}
        </Text>
        <Text style={styles.meta}>Buffered Offline Points: {pendingSyncCount}</Text>
      </View>

      <TouchableOpacity
        onPress={handleToggleDuty}
        style={[styles.button, onDuty ? styles.stopBtn : styles.startBtn]}
      >
        <Text style={styles.btnText}>{onDuty ? 'End Shift (Stop GPS)' : 'Start Shift (Go Live)'}</Text>
      </TouchableOpacity>

      <Modal visible={showDisclosure} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Background Location Disclosure</Text>
            <Text style={styles.modalBody}>
              GarunYaan collects location data to stream your assigned vehicle&apos;s live route to your
              fleet manager even when the app is closed or the screen is off, while you are On Duty.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setShowDisclosure(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Not Now</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleAcceptDisclosure} style={styles.confirmBtn}>
                <Text style={styles.btnText}>Allow &amp; Start Shift</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#081024', padding: 24, justifyContent: 'center' },
  brand: { color: '#FF7A00', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  vehicle: { color: '#F8FAFC', fontSize: 28, fontWeight: '800', marginBottom: 24 },
  card: { backgroundColor: '#0F172A', padding: 16, borderRadius: 12, marginBottom: 24 },
  statusLabel: { color: '#E2E8F0', fontSize: 15, fontWeight: '600' },
  meta: { color: '#94A3B8', fontSize: 13, marginTop: 8 },
  button: { paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  startBtn: { backgroundColor: '#FF7A00' },
  stopBtn: { backgroundColor: '#DC2626' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#0F172A', borderRadius: 16, padding: 20 },
  modalTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginBottom: 10 },
  modalBody: { color: '#CBD5E1', fontSize: 14, lineHeight: 20, marginBottom: 20 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  cancelBtn: { paddingVertical: 10, paddingHorizontal: 14 },
  cancelText: { color: '#94A3B8', fontWeight: '600' },
  confirmBtn: { backgroundColor: '#FF7A00', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
});
