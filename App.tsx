import {ScrollView, StatusBar, StyleSheet, Text, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';

// The first build is intentionally offline until the professional role is verified.
export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.page}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.brand}>Amani Pro</Text>
          <View style={styles.intro}>
            <Text accessibilityRole="header" style={styles.title}>Votre espace professionnel</Text>
            <Text style={styles.body}>
              Cette version de test ne permet pas encore de se connecter ni de consulter les dossiers.
            </Text>
          </View>
          <Text style={styles.label}>Préversion hors ligne</Text>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: '#FAF8F3'},
  content: {flexGrow: 1, padding: 28, gap: 36},
  brand: {fontSize: 24, fontWeight: '700', color: '#174D43'},
  intro: {flex: 1, justifyContent: 'center', gap: 16},
  title: {fontSize: 34, fontWeight: '700', color: '#173E36'},
  body: {fontSize: 18, lineHeight: 28, color: '#374D49'},
  label: {fontSize: 15, color: '#46615A'},
});
