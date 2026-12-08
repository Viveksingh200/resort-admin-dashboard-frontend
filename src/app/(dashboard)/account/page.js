"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import BankAccountForm from "@/features/account/components/BankAccountForm";
import {
  formatInr,
  getBookingChannelKey,
  useBankAccounts,
} from "@/features/account/hooks/useBankAccounts";
import {
  computePayoutBreakdown,
  useBookings,
} from "@/features/bookings/hooks/useBookings";
import { useProperties } from "@/features/properties/hooks/useProperties";
import { PRIOR_WALKIN_CASH_TOTAL } from "@/constants/account-data";
import { DEFAULT_PROPERTY_ID } from "@/constants/properties-data";

const LEDGER_TABS = ["All", "OTA", "Walk-in Cash", "Walk-in Online"];

export default function AccountPage() {
  const toast = useToast();
  const { activeProperty, activePropertyId } = useProperties();
  const { accounts, addBankAccount, updateBankAccount, removeBankAccount } =
    useBankAccounts();
  const { bookings } = useBookings();

  const [activeTab, setActiveTab] = useState("All");
  const [payoutMode, setPayoutMode] = useState("net");
  const [bankFilter, setBankFilter] = useState("All Accounts");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState(null);

  const summary = useMemo(() => {
    const grossByChannel = {};
    const netByChannel = {};
    let totalOtaCommission = 0;

    for (const booking of bookings) {
      const channel = getBookingChannelKey(booking);
      const payout = computePayoutBreakdown(
        booking,
        activeProperty.channelCommissions
      );
      grossByChannel[channel] =
        (grossByChannel[channel] || 0) + payout.grossAmount;
      netByChannel[channel] =
        (netByChannel[channel] || 0) + payout.netPayout;
      totalOtaCommission += payout.commissionAmount;
    }

    const activeChannelTotals =
      payoutMode === "net" ? netByChannel : grossByChannel;

    const enrichedAccounts = accounts.map((account) => {
      const appBreakdown = account.attachedApps.map((app) => {
        const prior = account.priorSettledByApp?.[app] || 0;
        const live = activeChannelTotals[app] || 0;
        return {
          app,
          total: prior + live,
        };
      });

      const totalEarned = appBreakdown.reduce((sum, item) => sum + item.total, 0);
      return {
        ...account,
        appBreakdown,
        totalEarned,
      };
    });

    const priorCashBase =
      activePropertyId === DEFAULT_PROPERTY_ID ? PRIOR_WALKIN_CASH_TOTAL : 0;
    const walkInCashTotal =
      priorCashBase + (activeChannelTotals["Walk-in Cash"] || 0);

    const walkInOnlineBase = accounts.reduce(
      (sum, acc) => sum + (acc.priorSettledByApp?.["Walk-in Online"] || 0),
      0
    );
    const walkInOnlineTotal =
      walkInOnlineBase + (activeChannelTotals["Walk-in Online"] || 0);

    const walkInTotal = walkInCashTotal + walkInOnlineTotal;

    const totalBankEarned = enrichedAccounts.reduce(
      (sum, acc) => sum + acc.totalEarned,
      0
    );
    const otaBankTotal = Math.max(0, totalBankEarned - walkInOnlineTotal);
    const grandTotalEarned = totalBankEarned + walkInCashTotal;

    return {
      enrichedAccounts,
      walkInCashTotal,
      walkInOnlineTotal,
      walkInTotal,
      otaBankTotal,
      totalBankEarned,
      grandTotalEarned,
      totalOtaCommission,
    };
  }, [accounts, bookings, activePropertyId, activeProperty.channelCommissions, payoutMode]);

  const channelToAccount = useMemo(() => {
    const map = {};
    for (const acc of accounts) {
      for (const app of acc.attachedApps) {
        map[app] = `${acc.bankName} · **** ${acc.accountLast4}`;
      }
    }
    return map;
  }, [accounts]);

  const ledgerEntries = useMemo(() => {
    return bookings.map((booking) => {
      const channelKey = getBookingChannelKey(booking);
      const isCash = channelKey === "Walk-in Cash";
      const bankLabel = isCash
        ? "Front Desk Cash Vault"
        : channelToAccount[channelKey] || "Unassigned Bank";
      const payout = computePayoutBreakdown(
        booking,
        activeProperty.channelCommissions
      );

      return {
        id: booking.id,
        guestName: booking.guestName,
        dateRange: booking.dateRange,
        bookingType: booking.bookingType,
        channelKey,
        paymentMethod: isCash ? "Cash" : "Online",
        bankLabel,
        amount:
          payoutMode === "net"
            ? formatInr(payout.netPayout)
            : formatInr(payout.grossAmount),
        commissionNote:
          payout.commissionPct > 0
            ? `Gross ${formatInr(payout.grossAmount)} · -${payout.commissionPct}% fee`
            : "0% fee (Direct)",
        settlementStatus: isCash
          ? "In Cash Drawer"
          : booking.paymentStatus === "Paid"
            ? "Credited"
            : "Pending",
      };
    });
  }, [bookings, channelToAccount, activeProperty.channelCommissions, payoutMode]);

  const filteredLedger = useMemo(() => {
    const query = search.trim().toLowerCase();
    return ledgerEntries.filter((entry) => {
      const matchesTab =
        activeTab === "All" ||
        (activeTab === "OTA" && entry.bookingType === "OTA") ||
        (activeTab === "Walk-in Cash" && entry.channelKey === "Walk-in Cash") ||
        (activeTab === "Walk-in Online" &&
          entry.channelKey === "Walk-in Online");

      const matchesBank =
        bankFilter === "All Accounts" || entry.bankLabel === bankFilter;

      const matchesSearch =
        !query ||
        entry.guestName.toLowerCase().includes(query) ||
        entry.id.toLowerCase().includes(query) ||
        entry.channelKey.toLowerCase().includes(query) ||
        entry.bankLabel.toLowerCase().includes(query);

      return matchesTab && matchesBank && matchesSearch;
    });
  }, [ledgerEntries, activeTab, bankFilter, search]);

  const editingAccount = useMemo(
    () => accounts.find((a) => a.id === editingAccountId) || null,
    [accounts, editingAccountId]
  );

  const otaSharePct =
    summary.grandTotalEarned > 0
      ? Math.round((summary.otaBankTotal / summary.grandTotalEarned) * 100)
      : 0;
  const walkInOnlinePct =
    summary.grandTotalEarned > 0
      ? Math.round((summary.walkInOnlineTotal / summary.grandTotalEarned) * 100)
      : 0;
  const walkInCashPct = Math.max(0, 100 - otaSharePct - walkInOnlinePct);

  function openAddBank() {
    setEditingAccountId(null);
    setIsModalOpen(true);
  }

  function openEditBank(acc) {
    setEditingAccountId(acc.id);
    setIsModalOpen(true);
  }

  function handleSaveBank(formData) {
    if (editingAccount) {
      updateBankAccount(editingAccount.id, formData);
      toast.success("Bank account updated", `${formData.bankName} ···· ${formData.accountLast4}`);
    } else {
      addBankAccount(formData);
      toast.success("Bank account connected", `${formData.bankName} ···· ${formData.accountLast4}`);
    }
    setIsModalOpen(false);
    setEditingAccountId(null);
  }

  function handleExportStatement() {
    const rows = [
      [
        "Booking ID",
        "Guest",
        "Channel",
        "Payment",
        "Credited Bank / Vault",
        "Amount",
        "Settlement",
      ],
      ...filteredLedger.map((e) => [
        e.id,
        e.guestName,
        e.channelKey,
        e.paymentMethod,
        e.bankLabel,
        e.amount,
        e.settlementStatus,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resortia-bank-settlements.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const columns = [
    {
      key: "guestName",
      label: "Booking & Guest",
      render: (row) => (
        <div>
          <p className="font-medium text-[#181e1b]">{row.guestName}</p>
          <p className="font-mono text-[10.5px] text-[#8a908c]">
            {row.id} · {row.dateRange}
          </p>
        </div>
      ),
    },
    {
      key: "channelKey",
      label: "Booking App / Walk-in",
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-[#181e1b]">{row.channelKey}</p>
          <p className="text-[11px] text-[#7c837e]">{row.paymentMethod}</p>
        </div>
      ),
    },
    {
      key: "bankLabel",
      label: "Credited Bank Account",
      render: (row) => (
        <span className="text-xs font-medium text-[#181e1b]">
          {row.bankLabel}
        </span>
      ),
    },
    {
      key: "settlementStatus",
      label: "Status",
      render: (row) => (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
            row.settlementStatus === "Credited"
              ? "bg-[#eaf1ec] text-[#1b4332]"
              : "bg-[#f4ece4] text-[#9d6b43]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              row.settlementStatus === "Credited"
                ? "bg-[#1b4332]"
                : "bg-[#b68964]"
            }`}
          />
          {row.settlementStatus}
        </span>
      ),
    },
    {
      key: "amount",
      label: payoutMode === "net" ? "Net Payout" : "Gross Amount",
      headerClassName: "text-right",
      cellClassName: "text-right tabular-nums",
      render: (row) => (
        <div>
          <p className="font-semibold text-[#181e1b]">{row.amount}</p>
          <p className="text-[10.5px] text-[#8a908c]">{row.commissionNote}</p>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            Bank Accounts · {activeProperty.name} ({activeProperty.location})
          </span>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.035em] text-[#181e1b] sm:text-[28px]">
            Account &amp; Bank Settlements
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e] sm:text-[13px]">
            Track which bank accounts receive payouts from each booking app, plus total walk-in earnings.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button
            variant="outline"
            size="md"
            onClick={handleExportStatement}
            className="w-full sm:w-auto"
          >
            <Icon name="download" className="h-3.5 w-3.5 text-[#5a635e]" />
            <span>Export statement</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={openAddBank}
            className="w-full sm:w-auto"
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>Add bank account</span>
          </Button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#eceae3] bg-white px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-[#181e1b]">Calculation Basis:</span>
          <div className="inline-flex rounded-md border border-[#eceae3] bg-[#faf9f6] p-0.5">
            {[
              { key: "net", label: "Net Bank Payout (After OTA %)" },
              { key: "gross", label: "Gross Tariff" },
            ].map((mode) => (
              <button
                key={mode.key}
                type="button"
                onClick={() => setPayoutMode(mode.key)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  payoutMode === mode.key
                    ? "bg-[#1b4332] text-white"
                    : "text-[#5a635e] hover:text-[#181e1b]"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[#7c837e]">
          <span>
            Live OTA fees deducted:{" "}
            <strong className="font-semibold tabular-nums text-[#b9503a]">
              -{formatInr(summary.totalOtaCommission)}
            </strong>
          </span>
          <Link href="/settings" className="font-medium text-[#1b4332] hover:underline">
            Edit % in Settings
          </Link>
        </div>
      </div>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-mono uppercase tracking-[0.1em] text-[#a7c7b7]">
            Total Earnings · All Accounts
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[#d8ece2]">
            {accounts.length} banks linked
          </span>
        </div>

        <p className="mt-2.5 text-2xl font-semibold tracking-[-0.03em] tabular-nums">
          {formatInr(summary.grandTotalEarned)}
        </p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            {
              label: "OTA Banks",
              value: formatInr(summary.otaBankTotal),
              bar: "bg-[#88e2b2]",
            },
            {
              label: "Walk-in Online",
              value: formatInr(summary.walkInOnlineTotal),
              bar: "bg-[#88e2b2]",
            },
            {
              label: "Walk-in Cash",
              value: formatInr(summary.walkInCashTotal),
              bar: "bg-[#d8ab82]",
            },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2"
            >
              <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
                {tile.label}
              </span>
              <span className="mt-1 block text-xs font-semibold tabular-nums">
                {tile.value}
              </span>
              <span className={`mt-1.5 block h-0.5 w-full rounded-full ${tile.bar}`} />
            </div>
          ))}
        </div>
      </section>

      <section className="hidden grid-cols-4 gap-4 sm:grid">
        {[
          {
            label: "Total Resort Earnings",
            value: formatInr(summary.grandTotalEarned),
            note: "All banks + cash drawer",
            tone: "text-[#181e1b]",
          },
          {
            label: "OTA Bank Earnings",
            value: formatInr(summary.otaBankTotal),
            note: "Booking.com · MMT · Airbnb · Agoda",
            tone: "text-[#1b4332]",
          },
          {
            label: "Walk-in Total Earned",
            value: formatInr(summary.walkInTotal),
            note: `Cash ${formatInr(summary.walkInCashTotal)} · Online ${formatInr(
              summary.walkInOnlineTotal
            )}`,
            tone: "text-[#9d6b43]",
          },
          {
            label: "Walk-in Cash Vault",
            value: formatInr(summary.walkInCashTotal),
            note: "Collected directly at desk",
            tone: "text-[#181e1b]",
          },
        ].map((card) => (
          <article
            key={card.label}
            className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
              {card.label}
            </p>
            <p
              className={`mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums ${card.tone}`}
            >
              {card.value}
            </p>
            <p className="mt-1 text-[11px] text-[#7c837e]">{card.note}</p>
          </article>
        ))}
      </section>

      <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#181e1b]">
              Walk-in vs OTA Revenue Split
            </h2>
            <p className="text-[11.5px] text-[#8a908c]">
              Walk-in total ({formatInr(summary.walkInTotal)}) split across Cash and Online merchant deposits
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#5a635e]">
            {otaSharePct}% OTA · {walkInOnlinePct}% Walk-in Online · {walkInCashPct}% Cash
          </span>
        </div>

        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-[#f0eee8]">
          <div
            style={{ width: `${otaSharePct}%` }}
            className="bg-[#1b4332]"
            title="OTA Bank Settlements"
          />
          <div
            style={{ width: `${walkInOnlinePct}%` }}
            className="bg-[#5a8f76]"
            title="Walk-in Online"
          />
          <div
            style={{ width: `${walkInCashPct}%` }}
            className="bg-[#c2956e]"
            title="Walk-in Cash"
          />
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-[11px] text-[#6c736f]">
              <span className="h-2 w-2 rounded-full bg-[#1b4332]" />
              OTA Channels (Bank Settled)
            </span>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#181e1b]">
              {formatInr(summary.otaBankTotal)}
            </p>
          </div>
          <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-[11px] text-[#6c736f]">
              <span className="h-2 w-2 rounded-full bg-[#5a8f76]" />
              Walk-in Online (UPI / Card)
            </span>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#181e1b]">
              {formatInr(summary.walkInOnlineTotal)}
            </p>
          </div>
          <div className="rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-[11px] text-[#6c736f]">
              <span className="h-2 w-2 rounded-full bg-[#c2956e]" />
              Walk-in Cash (Front Desk)
            </span>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#181e1b]">
              {formatInr(summary.walkInCashTotal)}
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#181e1b]">
              Connected Bank Accounts &amp; Booking Apps
            </h2>
            <p className="text-[11.5px] text-[#8a908c]">
              Click Edit on any bank to attach or reassign OTA apps &amp; Walk-in Online payouts
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {summary.enrichedAccounts.map((acc) => (
            <article
              key={acc.id}
              className="flex flex-col justify-between rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#eaf1ec] text-[#1b4332]">
                      <Icon name="bank" className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#181e1b]">
                          {acc.bankName}
                        </h3>
                        {acc.isPrimary ? (
                          <span className="rounded-md bg-[#eaf1ec] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[#1b4332]">
                            Primary
                          </span>
                        ) : null}
                      </div>
                      <p className="font-mono text-[11px] text-[#7c837e]">
                        A/C **** {acc.accountLast4} · {acc.ifsc}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditBank(acc)}
                      aria-label={`Edit ${acc.bankName}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#7c837e] hover:bg-[#f2f0ea] hover:text-[#181e1b]"
                    >
                      <Icon name="edit" className="h-3.5 w-3.5" />
                    </button>
                    {accounts.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeBankAccount(acc.id)}
                        aria-label={`Remove ${acc.bankName}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#7c837e] hover:bg-[#fcece8] hover:text-[#b9503a]"
                      >
                        <Icon name="trash" className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8a908c]">
                    Total Earned in Bank
                  </span>
                  <p className="mt-0.5 text-xl font-semibold tracking-[-0.03em] tabular-nums text-[#181e1b]">
                    {formatInr(acc.totalEarned)}
                  </p>
                  {acc.upiId ? (
                    <p className="mt-0.5 font-mono text-[10.5px] text-[#7c837e]">
                      UPI: {acc.upiId}
                    </p>
                  ) : null}
                </div>

                <div className="mt-3 space-y-1.5">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[#8a908c]">
                    Attached Booking Apps
                  </span>
                  {acc.appBreakdown.length === 0 ? (
                    <p className="text-xs text-[#8a908c]">
                      No booking apps attached yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#f2f0ea]">
                      {acc.appBreakdown.map((item) => (
                        <div
                          key={item.app}
                          className="flex items-center justify-between py-1.5 text-xs"
                        >
                          <span className="font-medium text-[#424b47]">
                            {item.app}
                          </span>
                          <span className="font-semibold tabular-nums text-[#181e1b]">
                            {formatInr(item.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 border-t border-[#f2f0ea] pt-2.5 text-[11px] text-[#7c837e]">
                {acc.accountType}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
        <div className="flex flex-col gap-3 border-b border-[#f0eee8] pb-0 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mb-px flex items-center gap-4 overflow-x-auto">
            {LEDGER_TABS.map((tab) => {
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

          <div className="flex flex-wrap items-center gap-2 pb-2.5">
            <select
              aria-label="Filter by bank account"
              value={bankFilter}
              onChange={(event) => setBankFilter(event.target.value)}
              className="h-8 rounded-lg border border-[#eceae3] bg-white px-2.5 text-xs text-[#181e1b] outline-none focus:border-[#1b4332]"
            >
              <option value="All Accounts">All Accounts</option>
              {accounts.map((acc) => {
                const label = `${acc.bankName} · **** ${acc.accountLast4}`;
                return (
                  <option key={acc.id} value={label}>
                    {label}
                  </option>
                );
              })}
              <option value="Front Desk Cash Vault">
                Front Desk Cash Vault
              </option>
            </select>

            <div className="relative flex-1 sm:w-48 sm:flex-none">
              <Icon
                name="search"
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a908c]"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search guest, app, bank..."
                aria-label="Search bank settlements"
                className="h-8 w-full rounded-lg border border-[#eceae3] bg-white pl-8 pr-2.5 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332]"
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredLedger}
          embedded
          emptyMessage="No settlement records match the selected filter."
          renderMobileCard={(row) => (
            <div className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-[#181e1b]">
                  {row.guestName}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#7c837e]">
                  {row.channelKey} · {row.bankLabel}
                </p>
                <p className="mt-0.5 font-mono text-[10.5px] text-[#8a908c]">
                  {row.id} · {row.dateRange}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-xs font-semibold tabular-nums text-[#181e1b]">
                  {row.amount}
                </span>
                <span className="text-[9.5px] text-[#8a908c]">
                  {row.commissionNote}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    row.settlementStatus === "Credited"
                      ? "bg-[#eaf1ec] text-[#1b4332]"
                      : "bg-[#f4ece4] text-[#9d6b43]"
                  }`}
                >
                  {row.settlementStatus}
                </span>
              </div>
            </div>
          )}
        />
      </section>

      <Modal
        isOpen={isModalOpen}
        title={
          editingAccount
            ? `Edit ${editingAccount.bankName}`
            : "Connect Bank Account"
        }
        subtitle="Attach OTA booking apps or Walk-in Online payments to settle into this bank."
        onClose={() => {
          setIsModalOpen(false);
          setEditingAccountId(null);
        }}
      >
        <BankAccountForm
          key={editingAccount?.id || "new"}
          initialAccount={editingAccount}
          onSubmit={handleSaveBank}
          onCancel={() => {
            setIsModalOpen(false);
            setEditingAccountId(null);
          }}
        />
      </Modal>
    </div>
  );
}
