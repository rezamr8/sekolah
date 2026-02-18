"use client";

import { WelcomeHeader } from "@/components/ui/welcome-header";
import { cn } from "@/lib/utils";
import { useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { Search, Bell, Moon, Plus, User, Shield, GraduationCap, Users as UsersIcon, Settings, BarChart, FileText } from "lucide-react";

// Base Roles Config
const baseRoles = [
  { name: "Admin", key: "ADMIN", type: "Full Access", color: "bg-primary/20", active: true },
  { name: "Teacher", key: "TEACHER", type: "Restricted", color: "bg-slate-100", active: false },
  { name: "Student", key: "STUDENT", type: "Portal Only", color: "bg-slate-100", active: false },
  { name: "Parent", key: "PARENT", type: "View Only", color: "bg-slate-100", active: false },
];

const modules = [
  { name: "Students", icon: "person" },
  { name: "Teachers", icon: "school" },
  { name: "Finance", icon: "payments" },
  { name: "Attendance", icon: "event_available" },
  { name: "Reports", icon: "bar_chart" },
  { name: "Settings", icon: "settings" },
];

export default function RBACPage() {
  const [selectedRole, setSelectedRole] = useState("Admin");
  
  // Fetch Real Stats
  const { data: roleStats } = useSWR('http://localhost:3000/users/stats', fetcher);

  const roles = baseRoles.map(r => ({
    ...r,
    users: roleStats?.find((s: any) => s.role === r.key)?.count || 0
  }));

  return (
    <div className="flex flex-col h-full bg-[#f8f6f6] min-h-screen font-display -m-6 lg:-m-8">
      
      <div className="flex-1 p-8 space-y-6">
        {/* Page Title */}
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Role-Based Access Control</h2>
            <p className="text-slate-500 text-sm mt-1">Manage organizational roles and granular permission levels for the entire portal.</p>
          </div>
          <div className="flex gap-3">
            <button className="px-4 py-2 text-sm font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-white transition-colors bg-white shadow-sm">
              Export Config
            </button>
            <button className="px-4 py-2 text-sm font-semibold text-[#ec5b13] bg-[#ec5b13]/10 rounded-lg hover:bg-[#ec5b13]/20 transition-colors border border-[#ec5b13]/20">
              Save All Changes
            </button>
            <button className="bg-[#ec5b13] hover:bg-[#ec5b13]/90 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all shadow-lg shadow-[#ec5b13]/20">
                <span className="material-symbols-outlined text-[18px]">add</span>
                Create Role
            </button>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6 items-start">
          {/* Roles Sidebar */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="font-bold text-sm text-slate-700">System Roles</h3>
                <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">5 Total</span>
              </div>
              <div className="p-2 space-y-1">
                {roles.map((role) => (
                  <button 
                    key={role.name}
                    onClick={() => setSelectedRole(role.name)}
                    className={cn(
                      "w-full flex items-center justify-between p-3 rounded-lg text-left transition-all border border-transparent",
                      selectedRole === role.name 
                        ? "bg-[#ec5b13]/10 border-l-4 border-l-[#ec5b13] border-y-[#ec5b13]/10 border-r-[#ec5b13]/10" 
                        : "hover:bg-slate-50 border-l-4 border-l-transparent"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "p-2 rounded-lg",
                        selectedRole === role.name ? "bg-[#ec5b13]/20 text-[#ec5b13]" : "bg-slate-100 text-slate-400"
                      )}>
                        <span className="material-symbols-outlined text-[20px]">
                          {role.name === 'Admin' ? 'admin_panel_settings' : 
                           role.name === 'Teacher' ? 'school' :
                           role.name === 'Student' ? 'face' :
                           role.name === 'Parent' ? 'family_restroom' : 'app_registration'}
                        </span>
                      </div>
                      <div>
                        <div className={cn("text-sm font-bold", selectedRole === role.name ? "text-[#ec5b13]" : "text-slate-900")}>
                          {role.name}
                        </div>
                        <div className="text-xs text-slate-500">{role.users} Users • {role.type}</div>
                      </div>
                    </div>
                    {role.active && <span className="w-2 h-2 rounded-full bg-green-500 ring-4 ring-green-500/20"></span>}
                  </button>
                ))}
              </div>
            </div>

            {/* User Assignment Summary */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h3 className="font-bold text-sm mb-4 text-slate-700">Assigned Users ({selectedRole})</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between group p-2 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">MT</div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-800">Marcus Thorne</span>
                      <span className="text-[10px] text-slate-500">marcus@school.edu</span>
                    </div>
                  </div>
                  <button className="text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100">
                    <span className="material-symbols-outlined text-[18px]">remove_circle</span>
                  </button>
                </div>
                <div className="flex items-center justify-between group p-2 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">EV</div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-800">Elena Vance</span>
                      <span className="text-[10px] text-slate-500">elena.v@school.edu</span>
                    </div>
                  </div>
                  <button className="text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100">
                    <span className="material-symbols-outlined text-[18px]">remove_circle</span>
                  </button>
                </div>
                <button className="w-full py-2 border-2 border-dashed border-slate-200 rounded-lg text-xs font-bold text-slate-400 hover:border-[#ec5b13] hover:text-[#ec5b13] transition-all uppercase tracking-wide mt-2">
                    + Assign New User
                </button>
              </div>
            </div>
          </div>

          {/* Permission Matrix */}
          <div className="col-span-12 lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#ec5b13]/10 rounded-xl flex items-center justify-center border border-[#ec5b13]/20">
                  <span className="material-symbols-outlined text-[#ec5b13] text-2xl font-bold">
                    {selectedRole === 'Admin' ? 'admin_panel_settings' : 'lock'}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">Role Permissions: {selectedRole}</h3>
                    <span className="bg-[#ec5b13]/10 text-[#ec5b13] text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-[#ec5b13]/20">Core</span>
                  </div>
                  <p className="text-sm text-slate-500 mt-1">Detailed granular control for this role.</p>
                </div>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg shadow-sm">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                <span className="text-xs font-bold text-green-700 uppercase tracking-wide">Status: Active</span>
              </div>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest w-1/3">Module Name</th>
                    <th className="px-4 py-4 text-center text-[10px] font-black uppercase text-slate-400 tracking-widest">Create</th>
                    <th className="px-4 py-4 text-center text-[10px] font-black uppercase text-slate-400 tracking-widest">Read</th>
                    <th className="px-4 py-4 text-center text-[10px] font-black uppercase text-slate-400 tracking-widest">Update</th>
                    <th className="px-4 py-4 text-center text-[10px] font-black uppercase text-slate-400 tracking-widest">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {modules.map((module) => (
                    <tr key={module.name} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-slate-400 group-hover:text-[#ec5b13] transition-colors">{module.icon}</span>
                          <span className="text-sm font-bold text-slate-700 group-hover:text-slate-900 transition-colors">{module.name}</span>
                        </div>
                      </td>
                      {['Create', 'Read', 'Update', 'Delete'].map((action) => (
                        <td key={action} className="px-4 py-5 text-center">
                          <input 
                            defaultChecked={selectedRole === 'Admin' || (selectedRole === 'Teacher' && action === 'Read')}
                            type="checkbox" 
                            className="w-5 h-5 rounded text-[#ec5b13] focus:ring-[#ec5b13]/30 cursor-pointer border-slate-300 transition-all hover:border-[#ec5b13]"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-6 border-t border-slate-100 flex items-center justify-between bg-slate-50/30">
              <div className="text-xs text-slate-400">
                Last modified by <span className="font-bold text-slate-600">Alex Rivera</span> on <span className="font-bold text-slate-600">Oct 24, 2023</span>
              </div>
              <div className="flex gap-3">
                <button className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors hover:underline decoration-[#ec5b13]/40 decoration-2 underline-offset-4">Reset to Default</button>
                <button className="px-6 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-black transition-all shadow-lg shadow-slate-900/10">Update Permissions</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
