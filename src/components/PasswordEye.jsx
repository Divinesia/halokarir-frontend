import {Eye,EyeOff} from 'lucide-react';
export default function PasswordEye({visible,onToggle,en}) {
  const Icon=visible?EyeOff:Eye;
  const label=en?(visible?'Hide password':'Show password'):(visible?'Sembunyikan kata sandi':'Tampilkan kata sandi');
  return <button type="button" className="lb-auth-password-toggle" aria-label={label}
    aria-pressed={visible} onClick={onToggle}>
    <Icon size={20} strokeWidth={1.8} aria-hidden="true" focusable="false"/>
  </button>;
}
