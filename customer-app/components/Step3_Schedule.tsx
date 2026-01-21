import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useState, useEffect } from 'react';
import { useBookingStore } from '../store/bookingStore';

interface Props {
    onNext: () => void;
    onBack: () => void;
}

export default function Step3_Schedule({ onNext, onBack }: Props) {
    const { selectedDate, selectedTime, setSchedule } = useBookingStore();
    const [localDate, setLocalDate] = useState<string | null>(selectedDate);
    const [localTime, setLocalTime] = useState<string | null>(selectedTime);

    // Generate next 7 days
    const getNextSevenDays = () => {
        const days = [];
        const today = new Date();

        for (let i = 0; i < 7; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);
            days.push({
                full: date.toISOString().split('T')[0], // YYYY-MM-DD
                day: date.toLocaleDateString('en-US', { weekday: 'short' }),
                number: date.getDate(),
                month: date.toLocaleDateString('en-US', { month: 'short' })
            });
        }
        return days;
    };

    // Generate time slots (8 AM - 6 PM)
    const getTimeSlots = () => {
        const slots = [];
        for (let hour = 8; hour <= 18; hour++) {
            const time12 = hour > 12 ? `${hour - 12}:00 PM` : hour === 12 ? '12:00 PM' : `${hour}:00 AM`;
            const time24 = `${hour.toString().padStart(2, '0')}:00`;
            slots.push({ display: time12, value: time24 });
        }
        return slots;
    };

    const dates = getNextSevenDays();
    const timeSlots = getTimeSlots();

    // Auto-select tomorrow at 10am in dev
    useEffect(() => {
        if (__DEV__ && !localDate && !localTime) {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            setLocalDate(tomorrow.toISOString().split('T')[0]);
            setLocalTime('10:00');
        }
    }, []);

    const handleContinue = () => {
        if (localDate && localTime) {
            setSchedule(localDate, localTime);
            onNext();
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>When should we come?</Text>
                <Text style={styles.subtitle}>Choose your date and time for service.</Text>

                {/* Date selector */}
                <Text style={styles.sectionLabel}>SELECT DATE</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.dateScroller}
                >
                    {dates.map((date) => (
                        <TouchableOpacity
                            key={date.full}
                            style={[
                                styles.dateCard,
                                localDate === date.full && styles.dateCardSelected
                            ]}
                            onPress={() => setLocalDate(date.full)}
                        >
                            <Text style={[
                                styles.dateDay,
                                localDate === date.full && styles.dateDaySelected
                            ]}>
                                {date.day}
                            </Text>
                            <Text style={[
                                styles.dateNumber,
                                localDate === date.full && styles.dateNumberSelected
                            ]}>
                                {date.number}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Time selector */}
                {localDate && (
                    <>
                        <Text style={styles.sectionLabel}>SELECT ARRIVAL WINDOW</Text>
                        <View style={styles.timeGrid}>
                            {timeSlots.map((slot) => (
                                <TouchableOpacity
                                    key={slot.value}
                                    style={[
                                        styles.timeSlot,
                                        localTime === slot.value && styles.timeSlotSelected
                                    ]}
                                    onPress={() => setLocalTime(slot.value)}
                                >
                                    <Text style={[
                                        styles.timeText,
                                        localTime === slot.value && styles.timeTextSelected
                                    ]}>
                                        {slot.display}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </>
                )}

                {!localDate && (
                    <View style={styles.placeholder}>
                        <Text style={styles.placeholderText}>
                            Select a date above to see available times
                        </Text>
                    </View>
                )}
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity style={styles.backButton} onPress={onBack}>
                    <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[
                        styles.continueButton,
                        (!localDate || !localTime) && styles.continueButtonDisabled
                    ]}
                    onPress={handleContinue}
                    disabled={!localDate || !localTime}
                >
                    <Text style={styles.continueButtonText}>Go to Payment</Text>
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
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#6B7280',
        marginBottom: 32,
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 0.5,
        marginBottom: 16,
        color: '#374151',
    },
    dateScroller: {
        marginBottom: 32,
    },
    dateCard: {
        backgroundColor: '#F9FAFB',
        borderWidth: 2,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        padding: 16,
        marginRight: 12,
        alignItems: 'center',
        minWidth: 80,
    },
    dateCardSelected: {
        backgroundColor: '#000',
        borderColor: '#000',
    },
    dateDay: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 8,
    },
    dateDaySelected: {
        color: '#9CA3AF',
    },
    dateNumber: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#374151',
    },
    dateNumberSelected: {
        color: '#fff',
    },
    timeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    timeSlot: {
        backgroundColor: '#F9FAFB',
        borderWidth: 2,
        borderColor: '#E5E7EB',
        borderRadius: 8,
        padding: 12,
        minWidth: '30%',
        alignItems: 'center',
    },
    timeSlotSelected: {
        backgroundColor: '#000',
        borderColor: '#000',
    },
    timeText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
    },
    timeTextSelected: {
        color: '#fff',
    },
    placeholder: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        borderStyle: 'dashed',
    },
    placeholderText: {
        fontSize: 14,
        color: '#9CA3AF',
        textAlign: 'center',
    },
    footer: {
        flexDirection: 'row',
        padding: 20,
        gap: 12,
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