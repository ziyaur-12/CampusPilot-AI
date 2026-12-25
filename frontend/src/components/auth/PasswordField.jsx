import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordField({ label, name, value, onChange, creating = false }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  const action = (visible ? "Hide " : "Show ") + label.toLowerCase();
  return (
    <div>
      <label htmlFor={name} className="mb-2 block font-semibold text-slate-700">{label}</label>
      <div className="relative">
        <input id={name} name={name} value={value} onChange={onChange} required
          autoComplete={creating ? "new-password" : "current-password"}
          type={visible ? "text" : "password"} minLength={creating ? 8 : undefined}
          placeholder={name === "confirmPassword" ? "Confirm password" : creating ? "At least 8 characters" : "Enter password"}
          className="w-full rounded-xl border border-slate-400 py-3 pl-3 pr-12 focus:outline-blue-600 [&::-ms-reveal]:hidden" />
        <button type="button" aria-label={action} title={action} aria-controls={name}
          onClick={() => setVisible(previous => !previous)}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-xl text-slate-600 hover:text-blue-700 focus-visible:ring-2">
          <Icon size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
