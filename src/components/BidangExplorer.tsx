"use client";

import React, { useState } from "react";
import { SmartImage } from "@/components/SmartImage";
import {
  CheckCircle2,
  Target,
  Award,
  Layers,
  UserCheck,
  Info,
} from "lucide-react";
import { bidangList, type Bidang } from "@/data/bidang";
import { BidangIcon } from "@/components/BidangIcon";
import { MacWindowHeader } from "@/components/MacWindowHeader";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";

interface BidangExplorerProps {
  initialId?: string;
  avatarMap?: Record<string, string>;
}

function PersonAvatar({
  name,
  avatarUrl,
  size = "md",
}: {
  name: string;
  avatarUrl?: string;
  size?: "sm" | "md";
}) {
  const cls = size === "sm" ? "h-9 w-9 rounded-xl text-[11px]" : "h-11 w-11 rounded-2xl text-xs";
  if (avatarUrl) {
    const dim = size === "sm" ? 36 : 44;
    return (
      <SmartImage
        src={avatarUrl}
        alt={name}
        width={dim}
        height={dim}
        className={`${cls} shrink-0 object-cover ring-2 ring-white/80 shadow-xs`}
      />
    );
  }
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0] || "")
    .join("");
  return (
    <div
      className={`${cls} shrink-0 flex items-center justify-center bg-gradient-to-br from-violet-600 to-purple-800 font-mono font-bold text-white shadow-xs`}
    >
      {initials}
    </div>
  );
}

export function BidangExplorer({ initialId, avatarMap = {} }: BidangExplorerProps) {
  const getAvatar = (npp: string, name: string) =>
    avatarMap[npp] || avatarMap[name.trim().toLowerCase()];
  const defaultBidang =
    bidangList.find((b) => b.id === initialId) ?? bidangList[0];
  const [selectedId, setSelectedId] = useState<string>(defaultBidang.id);
  const [activeSubIndex, setActiveSubIndex] = useState<number>(0);

  const activeBidang: Bidang =
    bidangList.find((b) => b.id === selectedId) ?? bidangList[0];

  const handleSelectBidang = (id: string) => {
    setSelectedId(id);
    setActiveSubIndex(0);
  };

  const activeSub =
    activeBidang.subBidang.length > 0
      ? activeBidang.subBidang[activeSubIndex] ?? activeBidang.subBidang[0]
      : null;

  return (
    /* macOS System Settings / Inspector Liquid Glass Split Window */
    <div className="liquid-glass-strong overflow-hidden rounded-3xl">
      <MacWindowHeader
        title={`GBHPK Inspector — ${activeBidang.name}`}
        rightSlot={
          <span className="font-mono text-[10px] font-semibold text-violet-700">
            {activeBidang.code}
          </span>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* macOS Frosted Sidebar */}
        <aside className="border-b border-white/70 bg-white/35 p-4 lg:col-span-4 lg:border-b-0 lg:border-r">
          <p className="px-2.5 pb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Pimpinan BPH & 5 Bidang Kerja
          </p>
          <div className="space-y-2">
            {bidangList.map((bidang) => {
              const active = bidang.id === activeBidang.id;
              return (
                <button
                  key={bidang.id}
                  type="button"
                  onClick={() => handleSelectBidang(bidang.id)}
                  className={`w-full rounded-2xl p-3.5 text-left transition-all ${
                    active
                      ? "btn-purple-glass"
                      : "bg-white/45 text-slate-800 border border-white/70 hover:bg-white/80 hover:border-violet-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-violet-100/90 text-violet-700"
                      }`}
                    >
                      <BidangIcon name={bidang.icon} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold">
                          {bidang.abbreviation}
                        </span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                            active
                              ? "bg-white/20 text-violet-100"
                              : "bg-violet-50 text-violet-700"
                          }`}
                        >
                          {bidang.code}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 truncate text-xs ${
                          active ? "text-violet-100/90" : "text-slate-500"
                        }`}
                      >
                        {bidang.name}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Inspector Pane */}
        <div key={activeBidang.id} className="tab-panel-enter p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-violet-200/45 pb-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-md shadow-violet-700/25">
                <BidangIcon name={activeBidang.icon} className="h-6 w-6" />
              </div>
              <div>
                <span className="font-mono text-xs font-semibold text-violet-700">
                  {activeBidang.code} · {activeBidang.abbreviation}
                </span>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  {activeBidang.name}
                </h2>
                <p className="mt-1 text-sm font-medium text-slate-500">
                  {activeBidang.tagline}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full liquid-glass-subtle px-3 py-1 font-mono text-xs font-semibold text-violet-800">
              <Layers className="h-3.5 w-3.5 text-violet-600" />
              {activeBidang.subBidang.length > 0
                ? `${activeBidang.subBidang.length} Sub Bidang`
                : "Bidang Langsung"}
            </span>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-slate-600 sm:text-base">
            {activeBidang.pendahuluan}
          </p>

          {/* Kepala Bidang Glass Card */}
          <div className="mt-6 rounded-2xl liquid-glass-subtle p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <PersonAvatar
                  name={activeBidang.kabidName}
                  avatarUrl={getAvatar(activeBidang.kabidNpp, activeBidang.kabidName)}
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900 inline-flex items-center gap-1.5">
                    {activeBidang.kabidName}
                    <UserCheck className="h-4 w-4 text-violet-600" />
                  </h3>
                  <p className="text-xs font-semibold text-violet-700">
                    {activeBidang.kabidTitle}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white/80 px-3 py-1 font-mono text-[11px] font-semibold text-slate-600 border border-white">
                NPM {activeBidang.kabidNpm} · NPP {activeBidang.kabidNpp}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {activeBidang.kabidDescription}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className={activeBidang.kabidTujuan ? "" : "md:col-span-2"}>
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-700">
                  Tugas Kepala Bidang
                </p>
                <ul className="mt-3 space-y-2.5">
                  {activeBidang.kabidTugas.map((task) => (
                    <li
                      key={task}
                      className="flex items-start gap-2.5 text-sm text-slate-600"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {activeBidang.kabidTujuan && (
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-700">
                    Tujuan Bidang
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {activeBidang.kabidTujuan.map((goal) => (
                      <li
                        key={goal}
                        className="flex items-start gap-2.5 text-sm text-slate-600"
                      >
                        <Target className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                        <span>{goal}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Sub Bidang macOS Segmented Section */}
          {activeBidang.subBidang.length > 0 && activeSub && (
            <div className="mt-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900">
                  Struktur Sub Bidang ({activeBidang.subBidang.length})
                </h3>
                <LiquidSegmentedControl
                  options={activeBidang.subBidang.map((sub, idx) => ({
                    value: String(idx),
                    label: sub.name,
                  }))}
                  value={String(activeSubIndex)}
                  onChange={(val) => setActiveSubIndex(Number(val))}
                  ariaLabel="Pilih Sub Bidang"
                />
              </div>

              <div
                key={activeSub.name}
                className="tab-panel-enter mt-4 rounded-2xl liquid-glass-tinted p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <PersonAvatar
                      name={activeSub.leaderName}
                      avatarUrl={getAvatar(activeSub.leaderNpp, activeSub.leaderName)}
                    />
                    <div>
                      <h4 className="text-base font-bold text-slate-900">
                        {activeSub.leaderName}
                      </h4>
                      <p className="text-xs font-semibold text-violet-700">
                        Ketua {activeSub.name}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-white/80 px-3 py-0.5 font-mono text-[11px] font-semibold text-slate-700 border border-white">
                    NPP {activeSub.leaderNpp}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                  {activeSub.pengertian}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-800">
                      Tugas Pokok
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {activeSub.tugas.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-sm text-slate-700"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-800">
                      Tujuan
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {activeSub.tujuan.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-sm text-slate-700"
                        >
                          <Target className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Staff / Jajaran Pengurus Resmi SK */}
          {activeBidang.staff.length > 0 && (
            <div className="mt-7 rounded-2xl liquid-glass-subtle p-5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-800">
                {activeBidang.id === "bph"
                  ? `Jajaran Pimpinan Inti BPH (${activeBidang.staff.length} Orang)`
                  : `Staff Bidang ${activeBidang.abbreviation} (${activeBidang.staff.length} Orang)`}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {activeBidang.staff.map((member) => (
                  <div
                    key={member.npp}
                    className="flex items-center gap-3 rounded-xl bg-white/75 px-3.5 py-2.5 border border-white"
                  >
                    <PersonAvatar
                      name={member.name}
                      avatarUrl={getAvatar(member.npp, member.name)}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {member.name}
                      </p>
                      {activeBidang.id === "bph" && (
                        <p className="truncate text-[11px] font-semibold text-violet-700">
                          {member.jabatan}
                        </p>
                      )}
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        NPM {member.npm} · NPP {member.npp}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Parameter Keberhasilan */}
          <div className="mt-7 rounded-2xl liquid-glass-subtle p-5">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-violet-700">
              <Award className="h-4 w-4" />
              Parameter Keberhasilan (GBHPK)
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {activeBidang.parameterKeberhasilan}
            </p>
            {activeBidang.keterangan && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-white/75 px-3.5 py-2.5 text-xs text-slate-600 border border-white">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-600" />
                <span>
                  <strong>Catatan GBHPK:</strong> {activeBidang.keterangan}
                </span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
