import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';

export function SupabaseSetupScreen() {
  const c = useTheme(useOwnly().themeMode);
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
      <View style={{ gap: 18, backgroundColor: c.surface, borderRadius: 24, padding: 22 }}>
        <Text style={{ color: c.primary, fontSize: 14, fontWeight: '700', letterSpacing: 1 }}>OWNLY · CONFIGURACIÓN</Text>
        <Text style={{ color: c.text, fontSize: 27, lineHeight: 34, fontWeight: '700' }}>Conecta tu proyecto de Supabase</Text>
        <Text style={{ color: c.muted, fontSize: 15, lineHeight: 22 }}>Ownly requiere tu proyecto para guardar y consultar los datos. Esta versión no crea datos de ejemplo ni guarda tus gastos en el teléfono.</Text>
        <View style={{ gap: 8, padding: 16, borderRadius: 16, backgroundColor: c.surfaceAlt }}>
          <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>Para conectarlo</Text>
          <Text style={{ color: c.muted, fontSize: 13, lineHeight: 20 }}>1. Copia .env.example a .env.{ '\n' }2. Añade la URL y la clave publishable del proyecto.{ '\n' }3. Ejecuta supabase/setup.sql una vez desde SQL Editor.{ '\n' }4. Permite ownly://** y exp://** en Authentication &gt; URL Configuration.{ '\n' }5. Reinicia Expo con npx expo start --clear.</Text>
        </View>
        <Text style={{ color: c.muted, fontSize: 12, lineHeight: 18 }}>Usa únicamente la clave publishable (o anon heredada). Nunca pongas una clave secret o service_role en la app.</Text>
      </View>
    </ScrollView>
  </SafeAreaView>;
}
