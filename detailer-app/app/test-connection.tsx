import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import Constants from 'expo-constants';

export default function TestConnection() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get Supabase config from env
    const supabaseUrl = 
      process.env.EXPO_PUBLIC_SUPABASE_URL || 
      Constants.expoConfig?.extra?.supabaseUrl ||
      Constants.manifest?.extra?.supabaseUrl;

    const supabaseAnonKey = 
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 
      Constants.expoConfig?.extra?.supabaseAnonKey ||
      Constants.manifest?.extra?.supabaseAnonKey;

    console.log('=== Direct Fetch Test ===');
    console.log('Supabase URL:', supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : 'MISSING');
    console.log('Supabase Key:', supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : 'MISSING');

    if (!supabaseUrl || !supabaseAnonKey) {
      setResult({
        error: 'Missing Supabase configuration',
        url: !supabaseUrl,
        key: !supabaseAnonKey,
      });
      setLoading(false);
      return;
    }

    // Test 1: Direct fetch to Supabase REST API
    console.log('Test 1: Testing direct fetch to Supabase REST API...');
    const startTime = Date.now();
    
    fetch(`${supabaseUrl}/rest/v1/businesses?select=count`, {
      method: 'GET',
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'count=exact',
      },
    })
      .then(async (response) => {
        const duration = Date.now() - startTime;
        console.log(`Response received in ${duration}ms`);
        console.log('Response status:', response.status);
        console.log('Response headers:', Object.fromEntries(response.headers.entries()));
        
        const text = await response.text();
        console.log('Response text:', text);
        
        let data;
        try {
          data = JSON.parse(text);
        } catch (e) {
          data = text;
        }

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${JSON.stringify(data)}`);
        }

        setResult({
          success: true,
          duration,
          status: response.status,
          data,
        });
      })
      .catch((err) => {
        const duration = Date.now() - startTime;
        console.error('Direct fetch error:', err);
        setResult({
          success: false,
          duration,
          error: err.message || err.toString(),
        });
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <Text style={styles.title}>Direct Supabase Connection Test</Text>
          <Text style={styles.subtitle}>Using native fetch (bypassing Supabase client)</Text>
          
          {loading ? (
            <View style={styles.statusBox}>
              <Text style={styles.statusText}>Testing connection...</Text>
            </View>
          ) : result ? (
            <View style={[styles.resultBox, result.success ? styles.successBox : styles.errorBox]}>
              <Text style={styles.resultTitle}>
                {result.success ? '✅ Success' : '❌ Error'}
              </Text>
              
              {result.duration && (
                <Text style={styles.resultText}>
                  Duration: {result.duration}ms
                </Text>
              )}
              
              {result.status && (
                <Text style={styles.resultText}>
                  HTTP Status: {result.status}
                </Text>
              )}
              
              {result.data && (
                <View style={styles.dataBox}>
                  <Text style={styles.dataTitle}>Response Data:</Text>
                  <Text style={styles.dataText}>
                    {JSON.stringify(result.data, null, 2)}
                  </Text>
                </View>
              )}
              
              {result.error && (
                <View style={styles.errorDetails}>
                  <Text style={styles.errorTitle}>Error:</Text>
                  <Text style={styles.errorText}>{result.error}</Text>
                </View>
              )}
            </View>
          ) : null}

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>Check Console</Text>
            <Text style={styles.infoText}>
              Open your development console to see detailed logs of the connection test.
            </Text>
            <Text style={styles.infoText}>
              This test bypasses the Supabase client and uses native fetch directly.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 30,
  },
  statusBox: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  statusText: {
    fontSize: 16,
    color: '#666',
  },
  resultBox: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 2,
  },
  successBox: {
    backgroundColor: '#f0fdf4',
    borderColor: '#22c55e',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#ef4444',
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  resultText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  dataBox: {
    marginTop: 15,
    padding: 15,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 8,
  },
  dataTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  dataText: {
    fontSize: 12,
    color: '#333',
    fontFamily: 'monospace',
  },
  errorDetails: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#991b1b',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#991b1b',
    fontFamily: 'monospace',
  },
  infoBox: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
});
