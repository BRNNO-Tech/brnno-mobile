import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';

// Import the steps
import Step1_Location from '../../components/Step1_Location';
import Step1_5_Vehicle from '../../components/Step1_5_Vehicle';
import Step2_Service from '../../components/Step2_Service';
import Step3_Schedule from '../../components/Step3_Schedule';
import Step4_Checkout from '../../components/Step4_Checkout';

export default function BookingWizard() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [currentStep, setCurrentStep] = useState(1);

    // Support step parameter from URL (e.g., /book?step=5)
    useEffect(() => {
        if (params.step) {
            const step = parseInt(params.step as string);
            if (step >= 1 && step <= 5) {
                setCurrentStep(step);
            }
        }
    }, [params.step]);

    const nextStep = () => setCurrentStep(prev => prev + 1);
    const prevStep = () => {
        if (currentStep === 1) router.back();
        else setCurrentStep(prev => prev - 1);
    };

    return (
        <View style={styles.container}>
            {/* Header / Progress Bar */}
            <SafeAreaView style={styles.header}>
                <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: `${currentStep * 20}%` }]} />
                </View>
                <TouchableOpacity onPress={prevStep} style={styles.backButton}>
                    <Text style={styles.backText}>← Back</Text>
                </TouchableOpacity>
            </SafeAreaView>

            {/* Step Switcher */}
            <View style={styles.content}>
                {currentStep === 1 && (
                    <Step1_Location onNext={nextStep} />
                )}
                {currentStep === 2 && (
                    <Step1_5_Vehicle onNext={nextStep} onBack={prevStep} />
                )}
                {currentStep === 3 && (
                    <Step2_Service onNext={nextStep} onBack={prevStep} />
                )}
                {currentStep === 4 && (
                    <Step3_Schedule onNext={nextStep} onBack={prevStep} />
                )}
                {currentStep === 5 && (
                    <Step4_Checkout onBack={prevStep} />
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: { backgroundColor: '#fff', zIndex: 10 },
    progressBar: { height: 4, backgroundColor: '#f0f0f0', width: '100%' },
    progressFill: { height: '100%', backgroundColor: '#000' },
    backButton: { padding: 15 },
    backText: { fontSize: 16, fontWeight: '600' },
    content: { flex: 1 },
});

