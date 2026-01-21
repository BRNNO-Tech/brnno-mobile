import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBookingStore } from '../store/bookingStore';

const PACKAGES = [
    {
        id: 'express',
        name: 'Express Wash',
        price: 45,
        duration: '45 min',
        description: 'Exterior hand wash, wheel cleaning, and tire dressing.',
        color: '#e5e7eb' // Light Gray
    },
    {
        id: 'signature',
        name: 'Signature Detail',
        price: 120,
        duration: '1.5 hrs',
        description: 'Full exterior + interior vacuum, dash wipe, and door jambs.',
        color: '#000000' // Black (Most Popular)
    },
    {
        id: 'premium',
        name: 'Premium Restoration',
        price: 250,
        duration: '3 hrs',
        description: 'Showroom ready. Clay bar, polish, leather treatment, and shampoo.',
        color: '#1f2937' // Dark Gray
    }
];

interface Step2_ServiceProps {
    onNext: () => void;
    onBack: () => void;
}

export default function Step2_Service({ onNext, onBack }: Step2_ServiceProps) {
    const { selectedService, setService } = useBookingStore();
    const [selectedPkg, setSelectedPkg] = useState<string | null>(
        __DEV__ ? 'signature' : selectedService || null
    );

    // Auto-select service in dev
    useEffect(() => {
        if (__DEV__ && !selectedService) {
            setSelectedPkg('signature');
            setService('signature', 120);
        }
    }, [selectedService, setService]);

    const handleSelect = (id: string) => {
        const pkg = PACKAGES.find(p => p.id === id);
        if (pkg) {
            setSelectedPkg(id);
            setService(id, pkg.price);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* HEADER */}
                <View style={styles.header}>
                    <Text style={styles.title}>Choose Service</Text>
                    <Text style={styles.subtitle}>Fixed pricing. No hidden fees.</Text>
                </View>

                {/* PACKAGE CARDS */}
                {PACKAGES.map((pkg) => {
                    const isSelected = selectedPkg === pkg.id;
                    const isDark = pkg.id !== 'express'; // Text color logic

                    return (
                        <TouchableOpacity
                            key={pkg.id}
                            onPress={() => handleSelect(pkg.id)}
                            style={[
                                styles.card,
                                isSelected && styles.cardSelected,
                                { backgroundColor: isSelected ? 'black' : 'white' }
                            ]}
                        >
                            <View style={styles.cardHeader}>
                                <Text style={[styles.pkgName, isSelected && styles.textWhite]}>
                                    {pkg.name}
                                </Text>
                                <Text style={[styles.pkgPrice, isSelected && styles.textWhite]}>
                                    ${pkg.price}
                                </Text>
                            </View>

                            <Text style={[styles.pkgDuration, isSelected ? styles.textGrayLight : styles.textGray]}>
                                ⏱ {pkg.duration}
                            </Text>

                            <Text style={[styles.pkgDesc, isSelected ? styles.textGrayLight : styles.textGray]}>
                                {pkg.description}
                            </Text>

                            {/* Checkmark Circle */}
                            <View style={[styles.radio, isSelected && styles.radioSelected]}>
                                {isSelected && <View style={styles.radioFill} />}
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {/* FOOTER BUTTONS */}
            <View style={styles.footer}>
                <View style={styles.buttonRow}>
                    {/* Back Button */}
                    <TouchableOpacity onPress={onBack} style={styles.backBtn}>
                        <Text style={styles.backBtnText}>Back</Text>
                    </TouchableOpacity>

                    {/* Continue Button */}
                    <TouchableOpacity
                        onPress={onNext}
                        disabled={!selectedPkg}
                        style={[styles.nextBtn, !selectedPkg && styles.disabledBtn]}
                    >
                        <Text style={styles.nextBtnText}>Select Time →</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    scrollContent: { padding: 20, paddingBottom: 100 },
    header: { marginBottom: 20 },
    title: { fontSize: 28, fontWeight: '800', color: '#111' },
    subtitle: { fontSize: 16, color: '#6b7280', marginTop: 5 },

    card: {
        padding: 20,
        borderRadius: 16,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        backgroundColor: 'white',
        // Shadow
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05, shadowRadius: 4, elevation: 2
    },
    cardSelected: {
        borderColor: 'black',
        transform: [{ scale: 1.02 }] // Slight pop effect
    },

    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
    pkgName: { fontSize: 18, fontWeight: 'bold', color: '#111' },
    pkgPrice: { fontSize: 18, fontWeight: 'bold', color: '#111' },
    pkgDuration: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
    pkgDesc: { fontSize: 14, lineHeight: 20 },

    // Colors
    textWhite: { color: 'white' },
    textGray: { color: '#4b5563' },
    textGrayLight: { color: '#9ca3af' },

    // Radio Button Styling
    radio: {
        position: 'absolute', bottom: 20, right: 20,
        width: 24, height: 24, borderRadius: 12,
        borderWidth: 2, borderColor: '#e5e7eb',
        alignItems: 'center', justifyContent: 'center'
    },
    radioSelected: { borderColor: 'white' },
    radioFill: { width: 12, height: 12, borderRadius: 6, backgroundColor: 'white' },

    // Footer
    footer: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: 'white', padding: 20,
        borderTopWidth: 1, borderTopColor: '#f3f4f6'
    },
    buttonRow: { flexDirection: 'row', gap: 15 },
    backBtn: {
        flex: 1, padding: 16, borderRadius: 12,
        backgroundColor: '#f3f4f6', alignItems: 'center'
    },
    backBtnText: { fontWeight: '600', color: '#374151' },
    nextBtn: {
        flex: 2, padding: 16, borderRadius: 12,
        backgroundColor: 'black', alignItems: 'center'
    },
    disabledBtn: { backgroundColor: '#9ca3af' },
    nextBtnText: { fontWeight: 'bold', color: 'white', fontSize: 16 }
});