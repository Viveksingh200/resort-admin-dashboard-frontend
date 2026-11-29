export const AVAILABLE_BOOKING_APPS = [
  "Booking.com",
  "MakeMyTrip",
  "Airbnb",
  "Agoda",
  "Walk-in Online",
];

export const INITIAL_BANK_ACCOUNTS = [
  {
    id: "BNK-01",
    bankName: "HDFC Bank",
    accountHolder: "Resortia Hospitality Pvt Ltd",
    accountLast4: "4821",
    ifsc: "HDFC0001420",
    upiId: "resortia.ota@hdfcbank",
    accountType: "Current A/C · Primary OTA",
    attachedApps: ["Booking.com", "MakeMyTrip"],
    priorSettledByApp: {
      "Booking.com": 142000,
      MakeMyTrip: 118500,
    },
    isPrimary: true,
  },
  {
    id: "BNK-02",
    bankName: "ICICI Bank",
    accountHolder: "Resortia Front Desk Merchant",
    accountLast4: "9104",
    ifsc: "ICIC0000381",
    upiId: "resortia.desk@icici",
    accountType: "Merchant A/C · Walk-in Online",
    attachedApps: ["Walk-in Online"],
    priorSettledByApp: {
      "Walk-in Online": 86000,
    },
    isPrimary: false,
  },
  {
    id: "BNK-03",
    bankName: "Axis Bank",
    accountHolder: "Resortia Sanctuary Escrow",
    accountLast4: "7732",
    ifsc: "UTIB0000914",
    upiId: "resortia.escrow@axisbank",
    accountType: "Current A/C · Global OTAs",
    attachedApps: ["Airbnb", "Agoda"],
    priorSettledByApp: {
      Airbnb: 68500,
      Agoda: 34200,
    },
    isPrimary: false,
  },
];

export const PRIOR_WALKIN_CASH_TOTAL = 74500;
