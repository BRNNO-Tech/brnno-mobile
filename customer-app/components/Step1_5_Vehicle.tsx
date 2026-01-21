import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { useBookingStore } from '../store/bookingStore';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../configs/supabase';

interface Props {
  onNext: () => void;
  onBack: () => void;
}

interface SavedVehicle {
  make: string;
  model: string;
  year: string;
  color: string;
  licensePlate?: string;
}

const COMMON_MAKES = [
  'Toyota', 'Honda', 'Ford', 'Chevrolet', 'Nissan', 
  'BMW', 'Mercedes-Benz', 'Audi', 'Tesla', 'Lexus',
  'Volkswagen', 'Hyundai', 'Kia', 'Mazda', 'Subaru'
];

const COLORS = [
  'Black', 'White', 'Silver', 'Gray', 'Red', 
  'Blue', 'Green', 'Brown', 'Yellow', 'Orange'
];

export default function Step1_5_Vehicle({ onNext, onBack }: Props) {
  const { vehicle, setVehicle } = useBookingStore();
  const { user } = useAuth();
  
  const [make, setMake] = useState(__DEV__ ? 'Tesla' : (vehicle?.make || ''));
  const [model, setModel] = useState(__DEV__ ? 'Model 3' : (vehicle?.model || ''));
  const [year, setYear] = useState(__DEV__ ? '2023' : (vehicle?.year || ''));
  const [color, setColor] = useState(__DEV__ ? 'White' : (vehicle?.color || ''));
  const [licensePlate, setLicensePlate] = useState(__DEV__ ? 'HW25L3' : (vehicle?.licensePlate || ''));

  const [showMakePicker, setShowMakePicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  
  const [savedVehicles, setSavedVehicles] = useState<SavedVehicle[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [showSaved, setShowSaved] = useState(true);

  useEffect(() => {
    if (user) {
      loadSavedVehicles();
    }
  }, [user]);

  const loadSavedVehicles = async () => {
    if (!user || !supabase) return;

    setLoadingVehicles(true);
    try {
      const { data: bookings, error } = await supabase
        .from('bookings')
        .select('vehicle')
        .eq('customer_id', user.id);

      if (error) {
        console.error('Error loading vehicles:', error);
        setSavedVehicles([]);
        return;
      }
      
      const vehicleMap = new Map();
      (bookings || []).forEach(booking => {
        if (booking.vehicle) {
          const vehicle = booking.vehicle;
          const key = `${vehicle.year}-${vehicle.make}-${vehicle.model}`;
          if (!vehicleMap.has(key)) {
            vehicleMap.set(key, {
              make: vehicle.make,
              model: vehicle.model,
              year: vehicle.year,
              color: vehicle.color,
              licensePlate: vehicle.license_plate || vehicle.licensePlate,
            });
          }
        }
      });

      setSavedVehicles(Array.from(vehicleMap.values()).slice(0, 3)); // Max 3
    } catch (error) {
      console.error('Error loading vehicles:', error);
      setSavedVehicles([]);
    } finally {
      setLoadingVehicles(false);
    }
  };

  const selectSavedVehicle = (vehicle: SavedVehicle) => {
    setMake(vehicle.make);
    setModel(vehicle.model);
    setYear(vehicle.year);
    setColor(vehicle.color);
    setLicensePlate(vehicle.licensePlate || '');
    setShowSaved(false);
  };

  const handleContinue = () => {
    if (!make.trim() || !model.trim() || !year.trim() || !color.trim()) {
      Alert.alert('Missing Info', 'Please fill in make, model, year, and color');
      return;
    }

    setVehicle({
      make: make.trim(),
      model: model.trim(),
      year: year.trim(),
      color: color.trim(),
      licensePlate: licensePlate.trim()
    });

    onNext();
  };

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={[
          styles.scrollContent,
          showColorPicker && styles.scrollContentWithColorPicker
        ]}
        scrollEnabled={!showMakePicker}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>What are we washing?</Text>
        <Text style={styles.subtitle}>Tell us about your vehicle</Text>

        {/* Saved Vehicles */}
        {user && savedVehicles.length > 0 && showSaved && (
          <View style={styles.savedSection}>
            <Text style={styles.savedTitle}>Your Vehicles</Text>
            {loadingVehicles ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              savedVehicles.map((veh, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.savedVehicleCard}
                  onPress={() => selectSavedVehicle(veh)}
                >
                  <View style={styles.savedVehicleIcon}>
                    <Text style={styles.savedVehicleIconText}>🚗</Text>
                  </View>
                  <View style={styles.savedVehicleInfo}>
                    <Text style={styles.savedVehicleName}>
                      {veh.year} {veh.make} {veh.model}
                    </Text>
                    <Text style={styles.savedVehicleDetails}>
                      {veh.color}
                      {veh.licensePlate && ` • ${veh.licensePlate}`}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
            <TouchableOpacity
              style={styles.newVehicleButton}
              onPress={() => setShowSaved(false)}
            >
              <Text style={styles.newVehicleText}>+ Add a different vehicle</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Vehicle Input Form (show if no saved or user wants new) */}
        {(!user || savedVehicles.length === 0 || !showSaved) && (
          <>
            {/* Make */}
        <Text style={styles.label}>Make *</Text>
        <TouchableOpacity 
          style={styles.pickerButton}
          onPress={() => setShowMakePicker(!showMakePicker)}
        >
          <Text style={[styles.pickerButtonText, !make && styles.placeholder]}>
            {make || 'Select make'}
          </Text>
          <Text style={styles.chevron}>▼</Text>
        </TouchableOpacity>

        {showMakePicker && (
          <View style={styles.pickerList}>
            <ScrollView 
              style={styles.pickerScroll}
              nestedScrollEnabled={true}
              keyboardShouldPersistTaps="handled"
            >
              {COMMON_MAKES.map((makeName) => (
                <TouchableOpacity
                  key={makeName}
                  style={styles.pickerItem}
                  onPress={() => {
                    setMake(makeName);
                    setShowMakePicker(false);
                  }}
                >
                  <Text style={styles.pickerItemText}>{makeName}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.pickerItem}
                onPress={() => {
                  setShowMakePicker(false);
                  // You could show a text input for "Other" here
                }}
              >
                <Text style={[styles.pickerItemText, styles.otherOption]}>Other (type below)</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}

        {/* Or type custom make */}
        {!showMakePicker && (
          <TextInput
            style={styles.input}
            placeholder="Or type make here"
            placeholderTextColor="#9CA3AF"
            value={make}
            onChangeText={setMake}
            autoCapitalize="words"
          />
        )}

        {/* Model */}
        <Text style={styles.label}>Model *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Camry, Model 3, F-150"
          placeholderTextColor="#9CA3AF"
          value={model}
          onChangeText={setModel}
          autoCapitalize="words"
        />

        {/* Year */}
        <Text style={styles.label}>Year *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., 2023"
          placeholderTextColor="#9CA3AF"
          value={year}
          onChangeText={setYear}
          keyboardType="numeric"
          maxLength={4}
        />

        {/* Color */}
        <Text style={styles.label}>Color *</Text>
        <TouchableOpacity 
          style={styles.pickerButton}
          onPress={() => setShowColorPicker(!showColorPicker)}
        >
          <Text style={[styles.pickerButtonText, !color && styles.placeholder]}>
            {color || 'Select color'}
          </Text>
          <Text style={styles.chevron}>▼</Text>
        </TouchableOpacity>

        {showColorPicker && (
          <View style={styles.colorGrid}>
            {COLORS.map((colorName) => (
              <TouchableOpacity
                key={colorName}
                style={[
                  styles.colorOption,
                  color === colorName && styles.colorOptionSelected
                ]}
                onPress={() => {
                  setColor(colorName);
                  setShowColorPicker(false);
                }}
              >
                <Text style={[
                  styles.colorOptionText,
                  color === colorName && styles.colorOptionSelectedText
                ]}>{colorName}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* License Plate (Optional) */}
        <Text style={styles.label}>License Plate (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., ABC1234"
          placeholderTextColor="#9CA3AF"
          value={licensePlate}
          onChangeText={(text) => setLicensePlate(text.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
        />

            <Text style={styles.helperText}>
              Helps us identify your vehicle when we arrive
            </Text>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.continueButton,
            (!make || !model || !year || !color) && styles.continueButtonDisabled
          ]}
          onPress={handleContinue}
          disabled={!make || !model || !year || !color}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100, // Space for footer
  },
  scrollContentWithColorPicker: {
    paddingBottom: 200, // Extra space when color picker is open
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#000',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 32,
  },
  savedSection: {
    marginBottom: 24,
  },
  savedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  savedVehicleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  savedVehicleIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  savedVehicleIconText: {
    fontSize: 24,
  },
  savedVehicleInfo: {
    flex: 1,
  },
  savedVehicleName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  savedVehicleDetails: {
    fontSize: 14,
    color: '#6B7280',
  },
  newVehicleButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  newVehicleText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '600',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#000',
  },
  pickerButton: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#000',
  },
  placeholder: {
    color: '#9CA3AF',
  },
  chevron: {
    fontSize: 12,
    color: '#6B7280',
  },
  pickerList: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    marginTop: 8,
    maxHeight: 200,
    zIndex: 1000,
    elevation: 5,
  },
  pickerScroll: {
    maxHeight: 200,
  },
  pickerItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  pickerItemText: {
    fontSize: 16,
    color: '#374151',
  },
  otherOption: {
    color: '#6B7280',
    fontStyle: 'italic',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  colorOption: {
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    minWidth: '30%',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 12,
  },
  colorOptionSelected: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  colorOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  colorOptionSelectedText: {
    color: '#fff',
  },
  helperText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  backButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginRight: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  continueButton: {
    flex: 2,
    backgroundColor: '#000',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

