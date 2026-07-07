import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useOutletContext } from "react-router-dom";
import { Bell, Mail, Clock, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";

export default function Notifications() {
  const { user } = useOutletContext();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    base44.entities.NotificationSetting.filter({ created_by_id: user?.id }).then(rows => {
      if (rows.length > 0) {
        setSettings(rows[0]);
      } else {
        setSettings({
          email_enabled: true,
          reminder_days_before: 1,
          quiet_hours_enabled: false,
          quiet_start: "22:00",
          quiet_end: "08:00",
        });
      }
      setLoading(false);
    });
  }, [user]);

  const update = (field, value) => setSettings(s => ({ ...s, [field]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      if (settings.id) {
        await base44.entities.NotificationSetting.update(settings.id, settings);
      } else {
        const created = await base44.entities.NotificationSetting.create(settings);
        setSettings(created);
      }
      toast({ title: "Notification preferences saved" });
    } catch {
      toast({ title: "Could not save preferences", variant: "destructive" });
    }
    setSaving(false);
  };

  if (loading || !settings) {
    return (
      <div className="p-8 flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><Bell className="w-6 h-6 text-indigo-600" />Notification Settings</h1>
        <p className="text-slate-500 mt-1">Choose how and when you receive assignment reminders</p>
      </div>

      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">Email reminders</h2>
                <p className="text-sm text-slate-500 mt-0.5">Get an email before an assignment is due</p>
              </div>
            </div>
            <Switch checked={settings.email_enabled} onCheckedChange={v => update("email_enabled", v)} />
          </div>
          {settings.email_enabled && (
            <div className="mt-5 pt-5 border-t border-slate-50">
              <Label className="text-sm">Send reminder</Label>
              <Select value={String(settings.reminder_days_before)} onValueChange={v => update("reminder_days_before", Number(v))}>
                <SelectTrigger className="mt-1.5 w-full sm:w-56"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 days before due date</SelectItem>
                  <SelectItem value="2">2 days before due date</SelectItem>
                  <SelectItem value="1">1 day before due date</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">Quiet hours</h2>
                <p className="text-sm text-slate-500 mt-0.5">No reminders during these hours</p>
              </div>
            </div>
            <Switch checked={settings.quiet_hours_enabled} onCheckedChange={v => update("quiet_hours_enabled", v)} />
          </div>
          {settings.quiet_hours_enabled && (
            <div className="mt-5 pt-5 border-t border-slate-50 grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">Quiet starts</Label>
                <Input type="time" value={settings.quiet_start} onChange={e => update("quiet_start", e.target.value)} className="mt-1.5" />
              </div>
              <div>
                <Label className="text-sm">Quiet ends</Label>
                <Input type="time" value={settings.quiet_end} onChange={e => update("quiet_end", e.target.value)} className="mt-1.5" />
              </div>
            </div>
          )}
        </div>

        <Button onClick={handleSave} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 w-full sm:w-auto">
          {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : <><Save className="w-4 h-4 mr-2" />Save Preferences</>}
        </Button>
      </div>
    </div>
  );
}