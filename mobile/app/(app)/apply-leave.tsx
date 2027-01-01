/** Apply for leave, or edit a pending request. */
import React, { useState, useMemo } from "react";
import { View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import dayjs from "dayjs";
import { Check, Umbrella } from "lucide-react-native";

import { Card, FormField, Press, PrimaryButton, Rise, ScreenScaffold, Skeletons, T } from "../../src/shared/components/ui";
import useTheme from "../../src/shared/hooks/useTheme";
import useAuthStore from "../../src/shared/store/authStore";
import {
  useLeavePolicies,
  useCreateLeaveRequest,
  useLeaveRequests,
} from "../../src/features/leaves/hooks/useLeaves";
import { leaveBalances } from "../../src/features/leaves/balances";
import { palette } from "../../src/shared/theme/tokens";
import { Calendar } from "../../src/features/attendance/components/Calendar";
import { pickRange } from "../../src/features/leaves/range";
import leavesApi from "../../src/features/leaves/api/leavesApi";
import { toast } from "../../src/shared/components/Toast";

const TODAY = dayjs().startOf("day").toDate();

export default function ApplyLeaveScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);

  // Edit mode params
  const params = useLocalSearchParams<{
    editId?: string;
    type?: string;
    fromDate?: string;
    toDate?: string;
    reason?: string;
  }>();
  const isEditMode = !!params.editId;

  // Form — prefill from params if editing
  const [leaveType, setLeaveType] = useState(params.type || "");
  const [fromDate, setFromDate] = useState(params.fromDate || "");
  const [toDate, setToDate] = useState(params.toDate || "");
  const [reason, setReason] = useState(params.reason || "");

  const [month, setMonth] = useState(() => dayjs(params.fromDate || undefined).format("YYYY-MM"));

  // Misc
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const { data: policies = [], isLoading: isLoadingPolicies } =
    useLeavePolicies();
  const createMutation = useCreateLeaveRequest();
  const requests = useLeaveRequests(user?.id);
  // Days left per type, shown only once the requests have loaded.
  const balances = requests.data
    ? leaveBalances(policies, requests.data.filter((r) => r.employeeId === user?.id), user?.id)
    : [];

  const activePolicies = useMemo(
    () => policies.filter((p) => p.isActive),
    [policies]
  );

  const calculatedDays = useMemo(() => {
    if (!fromDate || !toDate) return 0;
    const s = dayjs(fromDate);
    const e = dayjs(toDate);
    if (!s.isValid() || !e.isValid()) return 0;
    const d = e.diff(s, "day");
    return d >= 0 ? d + 1 : 0;
  }, [fromDate, toDate]);

  const todayStr = dayjs().format("YYYY-MM-DD");

  const pickDay = (day: string) => {
    const [from, to] = pickRange(fromDate, toDate, day);
    setFromDate(from);
    setToDate(to);
    setInlineError(null);
  };

  const handleSubmit = async () => {
    setInlineError(null);
    if (!leaveType) return setInlineError("Please select a leave type.");
    if (!fromDate) return setInlineError("Please select a start date.");
    if (!toDate) return setInlineError("Please select an end date.");
    if (!reason.trim())
      return setInlineError("Please provide a reason for your leave.");
    if (!isEditMode && fromDate < todayStr)
      return setInlineError("Start date cannot be in the past.");
    if (toDate < fromDate)
      return setInlineError("End date cannot be before start date.");

    // ── EDIT MODE: PUT request via direct API ──
    if (isEditMode && params.editId) {
      setIsUpdating(true);
      try {
        await leavesApi.updateRequest(params.editId, {
          type: leaveType,
          fromDate,
          toDate,
          days: calculatedDays,
          reason: reason.trim(),
        });
        toast.success('Request updated successfully');
        setTimeout(() => router.replace("/leave" as any), 1500);
      } catch (err: any) {
        setInlineError(
          err.response?.data?.message || "Failed to update request. Please try again."
        );
      } finally {
        setIsUpdating(false);
      }
      return;
    }

    // ── CREATE MODE: POST request ──
    createMutation.mutate(
      {
        employeeId: user?.id || "",
        employeeName: user?.name || "Employee",
        department: user?.department || "IT",
        type: leaveType,
        fromDate,
        toDate,
        days: calculatedDays,
        reason: reason.trim(),
        status: "Pending",
      },
      {
        onSuccess: () => {
          toast.success('Leave request submitted successfully');
          setTimeout(() => router.replace("/leave" as any), 1500);
        },
        onError: (err: any) => {
          setInlineError(
            err.response?.data?.message ||
              "Failed to submit request. Please try again."
          );
        },
      }
    );
  };

  const isBusy = createMutation.isPending || isUpdating;
  const dateText = (d: string) => (d ? dayjs(d).format("DD MMM YYYY") : "");

  const selected = activePolicies.find((p) => p.leaveName === leaveType);
  const left = balances.find((b) => b.policy.id === selected?.id)?.remaining;

  return (
    <ScreenScaffold title={isEditMode ? "Edit request" : "Apply leave"}>
      <Rise>
        <Card tone="yellow" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
          <T color={palette.ink}>{leaveType || "Leave request"}</T>
          <T v="hero" size={40} color={palette.ink} tabular numberOfLines={1} adjustsFontSizeToFit>
            {calculatedDays ? `${calculatedDays} ${calculatedDays === 1 ? "day" : "days"}` : "0 days"}
          </T>
          <T color={palette.ink} tabular>
            {calculatedDays ? `${dayjs(fromDate).format("D MMM")} – ${dayjs(toDate).format("D MMM YYYY")}` : "Tap a day; tap a later day for a range"}
          </T>
          {left === undefined ? null : <T color={palette.ink} tabular>{left % 1 === 0 ? left : left.toFixed(1)} left in balance</T>}
          </View>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: palette.ink, alignItems: "center", justifyContent: "center" }}>
            <Umbrella size={30} color={palette.yellow} />
          </View>
        </Card>
      </Rise>

      <Rise index={1}>
        <Calendar
          month={month}
          selected=""
          range={[fromDate, toDate]}
          min={todayStr}
          kindOf={() => undefined}
          onSelect={pickDay}
          onMonth={setMonth}
        />
      </Rise>

      <Rise index={2}>
        <Card style={{ gap: 14 }}>
          <View style={{ gap: 8 }}>
            <T v="row" weight="bold">Leave type</T>
            {isLoadingPolicies ? (
              <Skeletons rows={[44]} />
            ) : activePolicies.length === 0 ? (
              <T muted>No leave types available</T>
            ) : (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {activePolicies.map((policy) => {
                  const on = leaveType === policy.leaveName;
                  return (
                    <Press
                      key={policy.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      onPress={() => {
                        setLeaveType(policy.leaveName);
                        setInlineError(null);
                      }}
                      style={{ flexDirection: "row", gap: 6, minHeight: 48, paddingHorizontal: 18, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: on ? palette.green : colors.neutralLight }}
                    >
                      {on ? <Check size={16} color={palette.ink} strokeWidth={3} /> : null}
                      <T v="row" color={on ? palette.ink : colors.text}>{policy.leaveName}</T>
                    </Press>
                  );
                })}
              </View>
            )}
            {selected?.description ? <T v="caption" muted>{selected.description}</T> : null}
          </View>

          <FormField
            label="Reason"
            placeholder="Why do you need leave?"
            value={reason}
            multiline
            onChangeText={(v) => {
              setReason(v);
              setInlineError(null);
            }}
          />

          {inlineError ? <T v="caption" color={colors.danger} accessibilityLiveRegion="polite">{inlineError}</T> : null}

          <PrimaryButton kind="yellow" title={isEditMode ? "Update request" : "Submit request"} loading={isBusy} onPress={handleSubmit} />
        </Card>
      </Rise>
    </ScreenScaffold>
  );
}
