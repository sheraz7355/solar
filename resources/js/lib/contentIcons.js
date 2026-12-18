import {
  Award, BatteryCharging, Building2, ClipboardCheck, Factory, GraduationCap, Handshake, HardHat,
  Home, Snowflake, Sprout, Sun, UtensilsCrossed, Warehouse, Wheat, Wrench, Zap, ShieldCheck,
} from "lucide-react";

/** Icons the admin can pick for services, sectors and highlights. */
export const contentIcons = {
  sun: Sun,
  zap: Zap,
  battery: BatteryCharging,
  home: Home,
  building: Building2,
  factory: Factory,
  warehouse: Warehouse,
  sprout: Sprout,
  snowflake: Snowflake,
  wheat: Wheat,
  utensils: UtensilsCrossed,
  graduation: GraduationCap,
  wrench: Wrench,
  hardhat: HardHat,
  clipboard: ClipboardCheck,
  shield: ShieldCheck,
  award: Award,
  handshake: Handshake,
};

export const contentIcon = (name) => contentIcons[name] ?? Sun;
