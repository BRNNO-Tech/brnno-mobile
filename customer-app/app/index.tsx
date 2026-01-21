import React from 'react';
import { View, StyleSheet, Text, TouchableOpacity, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';

export default function HomeScreen() {
    const router = useRouter();
    const { user } = useAuth();

    const handleBookPress = () => {
        try {
            router.push('/book');
        } catch (error) {
            console.error('Navigation error:', error);
        }
    };

    const handleProfilePress = () => {
        if (user) {
            router.push('/profile');
        } else {
            router.push('/login');
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />
            
            {/* Header with Profile Icon */}
            <View style={styles.header}>
                <Text style={styles.logo}>BRNNO</Text>
                <TouchableOpacity 
                    style={styles.profileButton}
                    onPress={handleProfilePress}
                >
                    <Text style={styles.profileIcon}>
                        {user ? '👤' : '🔓'}
                    </Text>
                </TouchableOpacity>
            </View>

            <View style={styles.content}>
                {user && (
                    <Text style={styles.welcomeText}>
                        Welcome back, {user.displayName || 'there'}!
                    </Text>
                )}
                
                <Text style={styles.title}>Mobile Car Detailing</Text>
                <Text style={styles.subtitle}>
                    Professional detailing at your doorstep
                </Text>
                
                <TouchableOpacity 
                    style={styles.button}
                    onPress={handleBookPress}
                >
                    <Text style={styles.buttonText}>Book a Wash</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: 60,
    },
    logo: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#000',
    },
    profileButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        alignItems: 'center',
        justifyContent: 'center',
    },
    profileIcon: {
        fontSize: 20,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    welcomeText: {
        fontSize: 16,
        color: '#6B7280',
        marginBottom: 16,
    },
    title: {
        fontSize: 36,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 12,
        color: '#000',
    },
    subtitle: {
        fontSize: 18,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 48,
    },
    button: {
        backgroundColor: '#000',
        paddingVertical: 18,
        paddingHorizontal: 48,
        borderRadius: 12,
        minWidth: 200,
        alignItems: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },
});
