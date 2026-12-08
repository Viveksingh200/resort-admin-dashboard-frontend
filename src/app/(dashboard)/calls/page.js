"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import CallRecordingPlayer from "@/features/calls/components/CallRecordingPlayer";
import { CALL_LOGS } from "@/constants/calls-data";

const CALL_TABS = ["All", "Missed", "Incoming", "Outgoing", "Needs callback"];

const CALL_TYPE_ICON = {
  Missed: { icon: "phoneMissed", tone: "bg-[#fcece8] text-[#b9503a]" },
  Incoming: { icon: "phoneIncoming", tone: "bg-[#eaf1ec] text-[#1b4332]" },
  Outgoing: { icon: "phone", tone: "bg-[#f4ece4] text-[#9d6b43]" },
};

const CALLBACK_BADGE = {
  "Needs callback": "bg-[#fcece8] text-[#b9503a]",
  "Followed up": "bg-[#f4ece4] text-[#9d6b43]",
  Resolved: "bg-[#eaf1ec] text-[#1b4332]",
};

export default function CallsPage() {
  const toast = useToast();
  const [calls, setCalls] = useState(CALL_LOGS);
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedCallId, setSelectedCallId] = useState(CALL_LOGS[0].id);
  const [mobileModalCallId, setMobileModalCallId] = useState(null);

  const counts = useMemo(() => {
    const missed = calls.filter((c) => c.type === "Missed").length;
    const incoming = calls.filter((c) => c.type === "Incoming").length;
    const outgoing = calls.filter((c) => c.type === "Outgoing").length;
    const needsCallback = calls.filter(
      (c) => c.callbackStatus === "Needs callback"
    ).length;

    return {
      total: calls.length,
      missed,
      incoming,
      outgoing,
      needsCallback,
    };
  }, [calls]);

  const filteredCalls = useMemo(() => {
    const query = search.trim().toLowerCase();
    return calls.filter((call) => {
      const matchesTab =
        activeTab === "All" ||
        (activeTab === "Needs callback"
          ? call.callbackStatus === "Needs callback"
          : call.type === activeTab);

      const matchesSearch =
        !query ||
        call.callerName.toLowerCase().includes(query) ||
        call.phone.toLowerCase().includes(query) ||
        call.tag.toLowerCase().includes(query);

      return matchesTab && matchesSearch;
    });
  }, [calls, activeTab, search]);

  const selectedCall = useMemo(
    () => calls.find((c) => c.id === selectedCallId) || calls[0] || null,
    [calls, selectedCallId]
  );

  const mobileModalCall = useMemo(
    () => calls.find((c) => c.id === mobileModalCallId) || null,
    [calls, mobileModalCallId]
  );

  function toggleResolved(callId) {
    let nextLabel = "";
    let caller = "";
    setCalls((prev) =>
      prev.map((call) => {
        if (call.id !== callId) return call;
        const nextStatus =
          call.callbackStatus === "Needs callback"
            ? "Followed up"
            : "Needs callback";
        nextLabel = nextStatus;
        caller = call.callerName;
        return { ...call, callbackStatus: nextStatus };
      })
    );
    if (caller) {
      toast.success(`Call status: ${nextLabel}`, caller);
    }
  }

  function handleExportCsv() {
    const rows = [
      ["ID", "Caller", "Phone", "Type", "Duration", "Time", "Status", "Tag"],
      ...calls.map((c) => [
        c.id,
        c.callerName,
        c.phone,
        c.type,
        c.durationLabel,
        `${c.date} ${c.time}`,
        c.callbackStatus,
        c.tag,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resortia-call-recordings.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
              Front Desk Telephony · Today
            </span>
            <span className="hidden h-px w-8 bg-[#e0ded6] sm:inline-block" />
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.035em] text-[#181e1b] sm:text-[28px]">
            Calls &amp; Missed Recordings
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e] sm:text-[13px]">
            Listen to missed customer voicemails, read transcripts, and log callbacks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="md"
            onClick={handleExportCsv}
            className="w-full sm:w-auto"
          >
            <Icon name="download" className="h-3.5 w-3.5 text-[#5a635e]" />
            <span>Export call log</span>
          </Button>
        </div>
      </section>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white shadow-[0_6px_18px_rgba(20,53,39,0.18)]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#a7c7b7]">
            Call Recordings · Today
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10.5px] font-medium text-[#ffd8cf]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#eb8f7a]" />
            {counts.needsCallback} need callback
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-4 gap-2">
          {[
            { label: "Total", value: counts.total, bar: "bg-[#88e2b2]" },
            { label: "Incoming", value: counts.incoming, bar: "bg-[#88e2b2]" },
            { label: "Outgoing", value: counts.outgoing, bar: "bg-[#d8ab82]" },
            { label: "Missed", value: counts.missed, bar: "bg-[#eb8f7a]" },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2"
            >
              <span className="block font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-[#9ec0af]">
                {tile.label}
              </span>
              <span className="mt-1 block text-base font-semibold tabular-nums leading-tight text-white">
                {tile.value}
              </span>
              <span className={`mt-1.5 block h-0.5 w-full rounded-full ${tile.bar}`} />
            </div>
          ))}
        </div>
      </section>

      <section className="hidden grid-cols-1 gap-4 sm:grid sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Calls",
            value: counts.total,
            left: "All recorded lines",
            right: "100% captured",
            tone: "text-[#1b4332]",
            icon: "phone",
            iconBg: "bg-[#eaf1ec] text-[#1b4332]",
          },
          {
            label: "Missed Calls",
            value: counts.missed,
            left: "With guest voicemails",
            right: `${counts.needsCallback} need callback`,
            tone: "text-[#b9503a]",
            icon: "phoneMissed",
            iconBg: "bg-[#fcece8] text-[#b9503a]",
          },
          {
            label: "Incoming",
            value: counts.incoming,
            left: "Front desk answered",
            right: "Avg 2m 15s",
            tone: "text-[#1b4332]",
            icon: "phoneIncoming",
            iconBg: "bg-[#eaf1ec] text-[#1b4332]",
          },
          {
            label: "Outgoing",
            value: counts.outgoing,
            left: "Concierge follow-ups",
            right: "All logged",
            tone: "text-[#5a635e]",
            icon: "phone",
            iconBg: "bg-[#f4ece4] text-[#9d6b43]",
          },
        ].map((card) => (
          <article
            key={card.label}
            className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${card.iconBg}`}
                >
                  <Icon name={card.icon} className="h-3.5 w-3.5" />
                </span>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
                  {card.label}
                </span>
              </div>
            </div>
            <p className="mt-3.5 text-[24px] font-semibold leading-tight tracking-[-0.03em] tabular-nums text-[#181e1b] sm:text-[26px]">
              {card.value}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[#8a908c]">{card.left}</span>
              <span className={`font-medium ${card.tone}`}>{card.right}</span>
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="space-y-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5 lg:col-span-7">
          <div className="flex flex-col gap-3 border-b border-[#f0eee8] pb-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="-mb-px flex items-center gap-4 overflow-x-auto">
              {CALL_TABS.map((tab) => {
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`whitespace-nowrap border-b-2 pb-2.5 text-xs transition-colors ${
                      active
                        ? "border-[#181e1b] font-medium text-[#181e1b]"
                        : "border-transparent font-normal text-[#7c837e] hover:text-[#181e1b]"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            <div className="relative pb-2.5 sm:w-48">
              <Icon
                name="search"
                className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#8a908c]"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search guest or phone"
                aria-label="Search calls"
                className="h-8 w-full rounded-lg border border-[#eceae3] bg-white pl-8 pr-2.5 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332]"
              />
            </div>
          </div>

          <div className="divide-y divide-[#f2f0ea]">
            {filteredCalls.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#7c837e]">
                No calls match the selected filter.
              </div>
            ) : (
              filteredCalls.map((call) => {
                const typeStyle =
                  CALL_TYPE_ICON[call.type] || CALL_TYPE_ICON.Incoming;
                const isSelected = selectedCall?.id === call.id;

                return (
                  <div
                    key={call.id}
                    className={`flex items-center justify-between gap-3 py-3.5 transition-colors ${
                      isSelected ? "lg:bg-[#faf9f6] lg:px-2.5 lg:rounded-lg" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCallId(call.id);
                        if (window.matchMedia("(max-width: 1023px)").matches) {
                          setMobileModalCallId(call.id);
                        }
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eaf1ec] text-xs font-semibold text-[#1b4332]">
                        {call.initials}
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full ring-2 ring-white ${typeStyle.tone}`}
                        >
                          <Icon name={typeStyle.icon} className="h-2.5 w-2.5" />
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13px] font-medium text-[#181e1b]">
                            {call.callerName}
                          </span>
                          <span
                            className={`hidden rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline-flex ${
                              CALLBACK_BADGE[call.callbackStatus] ||
                              "bg-[#f2f1ec] text-[#5a635e]"
                            }`}
                          >
                            {call.callbackStatus}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-[#7c837e]">
                          {call.phone} · {call.tag}
                        </p>
                        {call.hasRecording ? (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#1b4332]">
                            <Icon name="play" className="h-2.5 w-2.5" />
                            <span>
                              Play recording ({call.durationLabel})
                            </span>
                          </p>
                        ) : null}
                      </div>
                    </button>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs font-medium tabular-nums text-[#181e1b]">
                        {call.time}
                      </span>
                      <span className="text-[10.5px] text-[#8a908c]">
                        {call.date}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="hidden rounded-lg border border-[#eceae3] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] lg:sticky lg:top-20 lg:col-span-5 lg:block lg:self-start">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
              Recording Inspector
            </span>
            {selectedCall ? (
              <span className="font-mono text-[10.5px] text-[#8a908c]">
                {selectedCall.id}
              </span>
            ) : null}
          </div>
          <CallRecordingPlayer
            key={selectedCall?.id}
            call={selectedCall}
            onToggleResolved={toggleResolved}
          />
        </section>
      </div>

      <div className="lg:hidden">
        <Modal
          isOpen={Boolean(mobileModalCall)}
          title="Call Recording"
          subtitle={mobileModalCall ? `${mobileModalCall.date} · ${mobileModalCall.time}` : ""}
          onClose={() => setMobileModalCallId(null)}
        >
          <CallRecordingPlayer
            key={mobileModalCall?.id}
            call={mobileModalCall}
            onToggleResolved={toggleResolved}
          />
        </Modal>
      </div>
    </div>
  );
}
