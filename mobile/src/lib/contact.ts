import { Linking } from 'react-native';
import { notify } from './notify';

// Opens the phone dialer: the whole app is "see the number, call directly".
export async function callNumber(phone: string) {
  try { await Linking.openURL(`tel:+91${phone}`); } catch { notify(`+91 ${phone}`); }
}

export async function openWhatsApp(phone: string, text: string) {
  try { await Linking.openURL(`https://wa.me/91${phone}?text=${encodeURIComponent(text)}`); } catch { notify(`+91 ${phone}`); }
}
