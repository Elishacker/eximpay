/* AUTO-GENERATED from mock-data.json by tools/sync-data.js — edit the JSON, not this file. */
window.MOCK_DATA = {
  "meta": {
    "name": "Exim Mobile — connected clickable mockup",
    "version": "1.0.0",
    "currency": "TZS"
  },
  "config": {
    "quickAmounts": [
      5000,
      10000,
      20000,
      50000
    ],
    "pinLength": 4,
    "maxPinAttempts": 3,
    "otpLength": 6,
    "otpResendSeconds": 60,
    "otpRejected": "000000",
    "minPasswordLength": 8,
    "minAge": 18,
    "biometricDelayMs": 1200,
    "otpDelayMs": 700,
    "loginDelayMs": 900,
    "lookupDelayMs": 1100,
    "nameCheckDelayMs": 900,
    "paymentDelayMs": 1900,
    "scanDetectDelayMs": 1800,
    "supportPhone": "+255 22 000 0000",
    "supportEmail": "support@example.co.tz",
    "cardBlockReasons": [
      "Lost",
      "Stolen",
      "Damaged",
      "Suspected fraud",
      "No longer needed"
    ],
    "supportWhatsApp": "+255 700 000 000",
    "headOffice": "Exim Tower, Ghana Avenue, Dar es Salaam"
  },
  "user": {
    "firstName": "Jackson",
    "lastName": "Mushi",
    "fullName": "Jackson Mushi",
    "username": "jackson.mushi",
    "customerNumber": "011063",
    "phone": "+255 754 123 678",
    "mpin": "1234",
    "biometricEnabled": true
  },
  "notifications": [
    {
      "title": "Salary received",
      "text": "TZS 1,850,000.00 credited to Savings Account •••• 3284",
      "time": "Today",
      "read": false
    },
    {
      "title": "LUKU token",
      "text": "Token 4821 0937 5521 0384 1102 for meter 0123",
      "time": "Yesterday",
      "read": false
    },
    {
      "title": "New: Scan & Pay",
      "text": "Pay any merchant with a QR code or Lipa Namba",
      "time": "2 days ago",
      "read": false
    },
    {
      "title": "New: Bundles",
      "text": "Pay once and skip fees on transfers and bills. Find Bundles in Quick Links.",
      "time": "Yesterday",
      "read": false
    }
  ],
  "transactions": [
    {
      "title": "Salary · Exim Bank",
      "sub": "Credit · Savings Account •••• 3284",
      "amount": 1850000,
      "currency": "TZS",
      "direction": "in",
      "icon": "wallet",
      "when": "Today"
    },
    {
      "title": "LUKU",
      "sub": "Bill payment · meter 04212345678",
      "amount": 20590,
      "currency": "TZS",
      "direction": "out",
      "icon": "zap",
      "when": "Yesterday"
    },
    {
      "title": "Juma Hassan",
      "sub": "Send to bank · CRDB Bank",
      "amount": 51180,
      "currency": "TZS",
      "direction": "out",
      "icon": "bank",
      "when": "12 Oct"
    },
    {
      "title": "Kariakoo Fresh Mart",
      "sub": "Lipa merchant · Airtel Money",
      "amount": 12300,
      "currency": "TZS",
      "direction": "out",
      "icon": "bag",
      "when": "11 Oct"
    },
    {
      "title": "Ally Juma",
      "sub": "Send to wallet · Airtel Money",
      "amount": 25200,
      "currency": "TZS",
      "direction": "out",
      "icon": "sendMobile",
      "when": "9 Oct"
    }
  ],
  "accounts": [
    {
      "id": "acc_savings",
      "name": "Savings Account",
      "type": "Savings Account",
      "label": "Savings Account",
      "number": "0011063284",
      "currency": "TZS",
      "balance": 2486350.75,
      "primary": true,
      "status": "ACTIVE",
      "online": true,
      "canPay": true,
      "branch": "Samora Avenue",
      "minBalance": 2000,
      "statement": [
        {
          "daysAgo": 0,
          "time": "08:14",
          "title": "Salary · Exim Bank",
          "cat": "Salary credit",
          "amount": 1850000,
          "dir": "in"
        },
        {
          "daysAgo": 1,
          "time": "19:42",
          "title": "LUKU · meter 04212345678",
          "cat": "Bill payment",
          "amount": 20590,
          "dir": "out"
        },
        {
          "daysAgo": 4,
          "time": "14:22",
          "title": "Remote Onus Pos Purchase at SHOPPERS PLAZA MASAKI",
          "cat": "Card purchase",
          "amount": 19300,
          "dir": "out"
        },
        {
          "daysAgo": 9,
          "time": "09:05",
          "title": "Tips: Bank Charges Payer Ref: 013-T20261202-0451",
          "cat": "Bank charge",
          "amount": 50,
          "dir": "out"
        },
        {
          "daysAgo": 9,
          "time": "09:05",
          "title": "(B2MNO) Tips: 013-T20261202-0451 to M-Pesa 0754 123 678",
          "cat": "Send to mobile",
          "amount": 1000,
          "dir": "out"
        },
        {
          "daysAgo": 11,
          "time": "23:59",
          "title": "Running A/C Interest Settlement",
          "cat": "Interest",
          "amount": 1761.25,
          "dir": "in"
        },
        {
          "daysAgo": 11,
          "time": "23:59",
          "title": "Wht @10% On Tzs 1761.25 debited from account",
          "cat": "Withholding tax",
          "amount": 176.12,
          "dir": "out"
        },
        {
          "daysAgo": 24,
          "time": "12:10",
          "title": "Juma Hassan · CRDB Bank",
          "cat": "Send to bank",
          "amount": 51180,
          "dir": "out"
        },
        {
          "daysAgo": 27,
          "time": "17:36",
          "title": "Kariakoo Fresh Mart · Lipa Namba",
          "cat": "Merchant payment",
          "amount": 12300,
          "dir": "out"
        },
        {
          "daysAgo": 31,
          "time": "08:02",
          "title": "Salary · Exim Bank",
          "cat": "Salary credit",
          "amount": 1850000,
          "dir": "in"
        },
        {
          "daysAgo": 41,
          "time": "23:59",
          "title": "Running A/C Interest Settlement",
          "cat": "Interest",
          "amount": 1702.4,
          "dir": "in"
        },
        {
          "daysAgo": 41,
          "time": "23:59",
          "title": "Wht @10% On Tzs 1702.40 debited from account",
          "cat": "Withholding tax",
          "amount": 170.24,
          "dir": "out"
        }
      ]
    },
    {
      "id": "acc_current",
      "name": "Current Account",
      "type": "Current Account",
      "label": "Current Account",
      "number": "0011063511",
      "currency": "TZS",
      "balance": 15000,
      "primary": false,
      "status": "ACTIVE",
      "online": true,
      "canPay": true,
      "branch": "Samora Avenue",
      "minBalance": 0,
      "statement": [
        {
          "daysAgo": 3,
          "time": "11:20",
          "title": "Cash deposit · Kariakoo branch",
          "cat": "Deposit",
          "amount": 120000,
          "dir": "in"
        },
        {
          "daysAgo": 3,
          "time": "11:21",
          "title": "Ledger fee",
          "cat": "Bank charge",
          "amount": 5000,
          "dir": "out"
        },
        {
          "daysAgo": 16,
          "time": "15:48",
          "title": "Cheque 000412 · Mwananchi Traders",
          "cat": "Cheque",
          "amount": 100000,
          "dir": "out"
        },
        {
          "daysAgo": 33,
          "time": "10:05",
          "title": "Monthly maintenance fee",
          "cat": "Bank charge",
          "amount": 5000,
          "dir": "out"
        }
      ]
    },
    {
      "id": "acc_haba",
      "name": "Haba na Haba Account",
      "type": "Haba na Haba Account",
      "label": "Haba na Haba",
      "number": "0011065173",
      "currency": "TZS",
      "balance": 186500,
      "primary": false,
      "status": "ACTIVE",
      "online": true,
      "canPay": false,
      "branch": "Kariakoo",
      "minBalance": 1000,
      "statement": [
        {
          "daysAgo": 2,
          "time": "07:30",
          "title": "Haba na Haba deposit from M-Pesa",
          "cat": "Deposit",
          "amount": 10000,
          "dir": "in"
        },
        {
          "daysAgo": 9,
          "time": "07:30",
          "title": "Haba na Haba deposit from M-Pesa",
          "cat": "Deposit",
          "amount": 10000,
          "dir": "in"
        },
        {
          "daysAgo": 11,
          "time": "23:59",
          "title": "Savings interest",
          "cat": "Interest",
          "amount": 412.5,
          "dir": "in"
        },
        {
          "daysAgo": 16,
          "time": "07:30",
          "title": "Haba na Haba deposit from M-Pesa",
          "cat": "Deposit",
          "amount": 10000,
          "dir": "in"
        },
        {
          "daysAgo": 30,
          "time": "07:30",
          "title": "Haba na Haba deposit from Airtel Money",
          "cat": "Deposit",
          "amount": 10000,
          "dir": "in"
        }
      ]
    },
    {
      "id": "acc_usd",
      "name": "Current Account",
      "type": "Current Account",
      "label": "Current Account USD",
      "number": "0011064027",
      "currency": "USD",
      "balance": 1250.4,
      "primary": false,
      "status": "ACTIVE",
      "online": true,
      "canPay": false,
      "branch": "EBTL, Exim Tower",
      "minBalance": 10,
      "statement": [
        {
          "daysAgo": 6,
          "time": "10:12",
          "title": "Inward SWIFT · Upwork Global Inc",
          "cat": "International transfer",
          "amount": 640,
          "dir": "in"
        },
        {
          "daysAgo": 6,
          "time": "10:12",
          "title": "Inward SWIFT charge",
          "cat": "Bank charge",
          "amount": 10,
          "dir": "out"
        },
        {
          "daysAgo": 35,
          "time": "16:40",
          "title": "Card purchase · Amazon Web Services",
          "cat": "Card purchase",
          "amount": 23.6,
          "dir": "out"
        }
      ]
    },
    {
      "id": "acc_usd_sav",
      "name": "Savings Account",
      "type": "Savings Account",
      "label": "Savings Account USD",
      "number": "0011069920",
      "currency": "USD",
      "balance": 320.5,
      "primary": false,
      "status": "DORMANT",
      "online": false,
      "canPay": false,
      "branch": "Samora Avenue",
      "minBalance": 10,
      "activation": "app",
      "lastActivity": "14 Mar 2025",
      "statement": []
    },
    {
      "id": "acc_cur_dorm",
      "name": "Current Account",
      "type": "Current Account",
      "label": "Current Account",
      "number": "0011060417",
      "currency": "TZS",
      "balance": 58200,
      "primary": false,
      "status": "DORMANT",
      "online": false,
      "canPay": false,
      "branch": "Kariakoo",
      "minBalance": 0,
      "activation": "branch",
      "lastActivity": "2 Aug 2024",
      "statement": []
    }
  ],
  "loans": [
    {
      "id": "loan_personal",
      "name": "Personal Loan",
      "type": "Personal Loan",
      "kind": "loan",
      "number": "0011037710",
      "currency": "TZS",
      "outstanding": 8450000,
      "amount": 15000000,
      "interestRate": null,
      "startDate": "2025-07-05",
      "endDate": "2028-06-05",
      "instalment": 450000,
      "nextDue": "2027-01-05",
      "paid": 18,
      "total": 36,
      "repaymentAccountId": "acc_savings",
      "status": "ACTIVE",
      "branch": "Samora Avenue",
      "statement": [
        {
          "daysAgo": 6,
          "time": "00:05",
          "title": "Loan instalment 18 of 36",
          "cat": "Repayment from Savings •••• 3284",
          "amount": 450000,
          "dir": "in"
        },
        {
          "daysAgo": 37,
          "time": "00:05",
          "title": "Loan instalment 17 of 36",
          "cat": "Repayment from Savings •••• 3284",
          "amount": 450000,
          "dir": "in"
        },
        {
          "daysAgo": 68,
          "time": "00:05",
          "title": "Loan instalment 16 of 36",
          "cat": "Repayment from Savings •••• 3284",
          "amount": 450000,
          "dir": "in"
        }
      ]
    }
  ],
  "accountProducts": [
    {
      "type": "Savings Account",
      "icon": "savings",
      "tagline": "Save and earn interest on your balance"
    },
    {
      "type": "Current Account",
      "icon": "wallet",
      "tagline": "For everyday payments and business transactions"
    },
    {
      "type": "Haba na Haba Account",
      "icon": "coins",
      "tagline": "Save little by little towards your goals"
    }
  ],
  "currencies": [
    {
      "code": "TZS",
      "name": "Tanzanian Shilling",
      "symbol": "TSh",
      "rate": 1
    },
    {
      "code": "USD",
      "name": "US Dollar",
      "symbol": "$",
      "rate": 2450
    }
  ],
  "quickLinks": [
    {
      "id": "send_bank",
      "label": "Send To Bank",
      "icon": "cashSwap",
      "open": "sendBank"
    },
    {
      "id": "send_mobile",
      "label": "Send To Mobile",
      "icon": "sendMobile",
      "open": "sendWallet"
    },
    {
      "id": "own_account",
      "label": "Own Account",
      "icon": "ownAccount",
      "open": "ownAccount"
    },
    {
      "id": "bills",
      "label": "Pay Bills",
      "icon": "bills",
      "open": "bills"
    },
    {
      "id": "luku",
      "label": "LUKU",
      "icon": "zap",
      "open": "bills",
      "biller": "luku"
    },
    {
      "id": "airtime",
      "label": "Airtime",
      "icon": "airtime",
      "open": "bills",
      "category": "telecom"
    },
    {
      "id": "government",
      "label": "Government Payments",
      "icon": "govPay",
      "open": "bills",
      "category": "government"
    },
    {
      "id": "bundles",
      "label": "Bundle",
      "icon": "signal",
      "open": "bundles"
    }
  ],
  "scanPay": {
    "qrScheme": "EXIMPAY://LIPA",
    "realCamera": "never",
    "cameraRotation": [
      "qr_kariakoo",
      "qr_mama",
      "qr_mlimani",
      "qr_zanzi"
    ],
    "minAmount": 100,
    "lipaLimitPerTxn": 1000000,
    "feeNote": "Incl. 18% VAT",
    "feeTiers": [
      {
        "upTo": 10000,
        "fee": 100
      },
      {
        "upTo": 50000,
        "fee": 300
      },
      {
        "upTo": 200000,
        "fee": 700
      },
      {
        "upTo": 500000,
        "fee": 1500
      },
      {
        "upTo": 1000000,
        "fee": 2500
      }
    ],
    "providers": {
      "wallets": [
        {
          "id": "mpesa",
          "name": "M-Pesa",
          "short": "MP",
          "color": "#E53935",
          "fee": 0
        },
        {
          "id": "airtel",
          "name": "Airtel Money",
          "short": "AM",
          "color": "#D81B60",
          "fee": 0
        },
        {
          "id": "mixx",
          "name": "Mixx by Yas",
          "short": "MX",
          "color": "#1E88E5",
          "fee": 0
        },
        {
          "id": "halopesa",
          "name": "HaloPesa",
          "short": "HP",
          "color": "#FB8C00",
          "fee": 0
        },
        {
          "id": "tpesa",
          "name": "T-Pesa",
          "short": "TP",
          "color": "#00897B",
          "fee": 0
        },
        {
          "id": "azampesa",
          "name": "Azam Pesa",
          "short": "AZ",
          "color": "#3949AB",
          "fee": 0
        }
      ],
      "banks": [
        {
          "id": "exim",
          "name": "Exim Bank",
          "short": "EX",
          "color": "#13306F",
          "fee": 0
        },
        {
          "id": "crdb",
          "name": "CRDB Bank",
          "short": "CR",
          "color": "#2E7D32",
          "fee": 500
        },
        {
          "id": "nmb",
          "name": "NMB Bank",
          "short": "NM",
          "color": "#0277BD",
          "fee": 500
        },
        {
          "id": "nbc",
          "name": "NBC Bank",
          "short": "NB",
          "color": "#C62828",
          "fee": 500
        },
        {
          "id": "stanbic",
          "name": "Stanbic Bank",
          "short": "SB",
          "color": "#1565C0",
          "fee": 500
        }
      ]
    },
    "merchants": [
      {
        "lipaNumber": "400218",
        "name": "Kariakoo Fresh Mart",
        "providerId": "airtel",
        "category": "Groceries",
        "verified": true,
        "status": "active",
        "behavior": "success"
      },
      {
        "lipaNumber": "556677",
        "name": "Mama Ntilie Kitchen",
        "providerId": "mpesa",
        "category": "Restaurant",
        "verified": true,
        "status": "active",
        "behavior": "success"
      },
      {
        "lipaNumber": "123456",
        "name": "Mlimani Pharmacy",
        "providerId": "mixx",
        "category": "Pharmacy",
        "verified": true,
        "status": "active",
        "behavior": "success"
      },
      {
        "lipaNumber": "334455",
        "name": "Zanzi Boutique",
        "providerId": "nmb",
        "category": "Fashion",
        "verified": true,
        "status": "active",
        "behavior": "success"
      },
      {
        "lipaNumber": "789012",
        "name": "Bongo Electronics",
        "providerId": "halopesa",
        "category": "Electronics",
        "verified": true,
        "status": "active",
        "behavior": "provider_timeout"
      },
      {
        "lipaNumber": "246810",
        "name": "Sokoni Hardware",
        "providerId": "tpesa",
        "category": "Hardware",
        "verified": false,
        "status": "inactive",
        "behavior": "success"
      }
    ],
    "qrCodes": [
      {
        "id": "qr_kariakoo",
        "label": "Kariakoo Fresh Mart",
        "note": "Static merchant QR",
        "payload": "EXIMPAY://LIPA?n=400218&p=airtel",
        "expected": "success"
      },
      {
        "id": "qr_mama",
        "label": "Mama Ntilie Kitchen",
        "note": "Static merchant QR",
        "payload": "EXIMPAY://LIPA?n=556677&p=mpesa",
        "expected": "success"
      },
      {
        "id": "qr_mlimani",
        "label": "Mlimani Pharmacy",
        "note": "Static merchant QR",
        "payload": "EXIMPAY://LIPA?n=123456&p=mixx",
        "expected": "success"
      },
      {
        "id": "qr_zanzi",
        "label": "Zanzi Boutique",
        "note": "Static merchant QR · bank merchant, TZS 500 fee",
        "payload": "EXIMPAY://LIPA?n=334455&p=nmb",
        "expected": "success"
      },
      {
        "id": "qr_bongo",
        "label": "Bongo Electronics",
        "note": "Provider times out → payment not completed",
        "payload": "EXIMPAY://LIPA?n=789012&p=halopesa",
        "expected": "payment_failed"
      },
      {
        "id": "qr_unknown",
        "label": "Unknown merchant",
        "note": "Payment QR, but Lipa Namba 999999 does not exist",
        "payload": "EXIMPAY://LIPA?n=999999&p=mpesa",
        "expected": "lookup_failed"
      },
      {
        "id": "qr_inactive",
        "label": "Sokoni Hardware",
        "note": "Merchant account is inactive",
        "payload": "EXIMPAY://LIPA?n=246810&p=tpesa",
        "expected": "lookup_failed"
      },
      {
        "id": "qr_website",
        "label": "Website link QR",
        "note": "Not a payment QR",
        "payload": "https://instagram.com/kariakoo.freshmart",
        "expected": "invalid_qr"
      },
      {
        "id": "qr_wifi",
        "label": "Wi-Fi QR",
        "note": "Not a payment QR",
        "payload": "WIFI:T:WPA;S:Kariakoo_Guest;P:karibu123;;",
        "expected": "invalid_qr"
      }
    ]
  },
  "sendBank": {
    "speed": "Instant · TIPS",
    "feeTZS": 1180,
    "failAtOrAbove": 1000000,
    "notFoundEndsWith": "000",
    "minAmount": 1000,
    "banks": [
      {
        "id": "exim",
        "short": "EB",
        "name": "Exim Bank",
        "fee": 590
      },
      {
        "id": "nmb",
        "short": "NM",
        "name": "NMB Bank"
      },
      {
        "id": "crdb",
        "short": "CR",
        "name": "CRDB Bank"
      },
      {
        "id": "nbc",
        "short": "NB",
        "name": "NBC Bank"
      },
      {
        "id": "stanbic",
        "short": "SB",
        "name": "Stanbic Bank"
      },
      {
        "id": "equity",
        "short": "EQ",
        "name": "Equity Bank"
      },
      {
        "id": "dcb",
        "short": "DC",
        "name": "DCB Commercial Bank"
      },
      {
        "id": "azania",
        "short": "AZ",
        "name": "Azania Bank"
      }
    ],
    "recipients": [
      {
        "id": "bk_01",
        "name": "Juma Hassan",
        "bankId": "crdb",
        "account": "0152307741",
        "favourite": true,
        "last": "Yesterday"
      },
      {
        "id": "bk_02",
        "name": "Anna Massawe",
        "bankId": "nmb",
        "account": "2201936210",
        "favourite": false,
        "last": "Mon"
      },
      {
        "id": "bk_03",
        "name": "Baraka Mushi",
        "bankId": "exim",
        "account": "1012038112",
        "favourite": true,
        "last": "12 Sep"
      },
      {
        "id": "bk_04",
        "name": "Thomas Lyimo",
        "bankId": "nbc",
        "account": "4401001183",
        "favourite": false,
        "last": ""
      },
      {
        "id": "bk_05",
        "name": "Salma Ally",
        "bankId": "stanbic",
        "account": "9120309012",
        "favourite": true,
        "last": ""
      },
      {
        "id": "bk_06",
        "name": "Rehema Said",
        "bankId": "crdb",
        "account": "0152302090",
        "favourite": true,
        "last": ""
      },
      {
        "id": "bk_07",
        "name": "Peter Mrema",
        "bankId": "equity",
        "account": "3001004406",
        "favourite": false,
        "last": ""
      },
      {
        "id": "bk_08",
        "name": "Neema Kimaro",
        "bankId": "nbc",
        "account": "4401003320",
        "favourite": true,
        "last": ""
      },
      {
        "id": "bk_09",
        "name": "David Mollel",
        "bankId": "azania",
        "account": "5500201205",
        "favourite": true,
        "last": ""
      }
    ],
    "directory": [
      {
        "name": "Grace Mwangale",
        "bankId": "nmb",
        "account": "2201938042"
      }
    ],
    "generatedNames": [
      "Amina Juma",
      "Hassan Mwakyusa",
      "Fatuma Rashidi",
      "Joseph Kileo",
      "Neema Swai",
      "Daniel Msuya",
      "Zainab Omari",
      "Emmanuel Nyerere",
      "Mariam Kessy",
      "Said Mkapa",
      "Upendo Ngowi",
      "Salim Bakari"
    ]
  },
  "sendWallet": {
    "feeNote": "Incl. 18% VAT",
    "feeTiers": [
      {
        "upTo": 2999,
        "fee": 200
      },
      {
        "upTo": 4999,
        "fee": 350
      },
      {
        "upTo": 9999,
        "fee": 600
      },
      {
        "upTo": 19999,
        "fee": 900
      },
      {
        "upTo": 29999,
        "fee": 1200
      },
      {
        "upTo": 49999,
        "fee": 1500
      },
      {
        "upTo": 99999,
        "fee": 2000
      },
      {
        "upTo": 199999,
        "fee": 3000
      },
      {
        "upTo": 299999,
        "fee": 4000
      },
      {
        "upTo": 499999,
        "fee": 5500
      },
      {
        "upTo": 999999,
        "fee": 7000
      },
      {
        "upTo": 999999999,
        "fee": 9000
      }
    ],
    "minAmount": 1000,
    "failAmountEndsWith": "4",
    "feeErrorEndsWith": "99",
    "notRegisteredEndsWith": "9",
    "lookupErrorEndsWith": "7",
    "autoAdvance": true,
    "providers": [
      {
        "id": "mpesa",
        "name": "M-Pesa",
        "short": "MP",
        "color": "#E53935",
        "network": "Vodacom",
        "prefixes": [
          "074",
          "075",
          "076"
        ]
      },
      {
        "id": "airtel",
        "name": "Airtel Money",
        "short": "AM",
        "color": "#D81B60",
        "network": "Airtel",
        "prefixes": [
          "068",
          "069",
          "078"
        ]
      },
      {
        "id": "mixx",
        "name": "Mixx by Yas",
        "short": "MX",
        "color": "#1E88E5",
        "network": "Yas",
        "prefixes": [
          "065",
          "067",
          "071",
          "077"
        ]
      },
      {
        "id": "halopesa",
        "name": "HaloPesa",
        "short": "HP",
        "color": "#FB8C00",
        "network": "Halotel",
        "prefixes": [
          "061",
          "062"
        ]
      },
      {
        "id": "tpesa",
        "name": "T-Pesa",
        "short": "TP",
        "color": "#00897B",
        "network": "TTCL",
        "prefixes": [
          "073"
        ]
      },
      {
        "id": "azampesa",
        "name": "Azam Pesa",
        "short": "AZ",
        "color": "#3949AB",
        "network": "",
        "prefixes": []
      }
    ],
    "recipients": [
      {
        "id": "w_01",
        "name": "Neema Mwakasege",
        "phone": "0754312456",
        "providerId": "mpesa",
        "favourite": true,
        "last": "2 days ago"
      },
      {
        "id": "w_02",
        "name": "Ally Juma",
        "phone": "0688765432",
        "providerId": "airtel",
        "favourite": true,
        "last": "3 hours ago"
      },
      {
        "id": "w_03",
        "name": "Asha Massawe",
        "phone": "0713210986",
        "providerId": "mixx",
        "favourite": true,
        "last": "8 days ago"
      },
      {
        "id": "w_04",
        "name": "Ibrahim Sani",
        "phone": "0622334410",
        "providerId": "halopesa",
        "favourite": true,
        "last": ""
      },
      {
        "id": "w_05",
        "name": "Zawadi Lyimo",
        "phone": "0765778802",
        "providerId": "mpesa",
        "favourite": true,
        "last": ""
      },
      {
        "id": "w_06",
        "name": "Fatuma Ally",
        "phone": "0732665544",
        "providerId": "tpesa",
        "favourite": false,
        "last": "Yesterday"
      },
      {
        "id": "w_07",
        "name": "Baraka Mushi",
        "phone": "0623887766",
        "providerId": "halopesa",
        "favourite": false,
        "last": "5 days ago"
      },
      {
        "id": "w_08",
        "name": "Halima Swai",
        "phone": "0715223344",
        "providerId": "azampesa",
        "favourite": false,
        "last": "25 Sep"
      },
      {
        "id": "w_09",
        "name": "Hamisi Shirima",
        "phone": "0784455662",
        "providerId": "airtel",
        "favourite": false,
        "last": ""
      }
    ],
    "contacts": [
      {
        "name": "Rashid Ally",
        "phone": "0754123678"
      },
      {
        "name": "Amina Mtui",
        "phone": "0689445120"
      },
      {
        "name": "Joseph Kimaro",
        "phone": "0712998221"
      },
      {
        "name": "Grace Mushi",
        "phone": "0621334556"
      },
      {
        "name": "Daniel Massawe",
        "phone": "0733112334"
      },
      {
        "name": "Mwajuma Kambona",
        "phone": "0755667880"
      },
      {
        "name": "Peter Swai",
        "phone": "0791556778"
      },
      {
        "name": "Zainab Urassa",
        "phone": "0786221445"
      },
      {
        "name": "Emmanuel Lyimo",
        "phone": "0718998776"
      },
      {
        "name": "Sarah Kazwala",
        "phone": "0626443210"
      },
      {
        "name": "Bakari Mrema",
        "phone": "0744776554"
      },
      {
        "name": "Neema Sekeloa",
        "phone": "0715332119"
      },
      {
        "name": "Yusuf Ndaki",
        "phone": "0734664337"
      },
      {
        "name": "Rehema Mgaya",
        "phone": ""
      }
    ],
    "generatedNames": [
      "Rashid Ally",
      "Amina Mtui",
      "Joseph Kimaro",
      "Grace Mushi",
      "Daniel Massawe",
      "Mwajuma Kambona",
      "Zainab Urassa",
      "Emmanuel Lyimo"
    ]
  },
  "ownAccount": {
    "fee": {
      "amount": 1000,
      "currency": "TZS",
      "vatRate": 0.18
    },
    "limits": {
      "minTZS": 1000,
      "maxTZS": 50000000
    },
    "remarksMax": 50,
    "scenarios": {
      "1111": {
        "code": "DAILY_LIMIT",
        "message": "You have reached your daily transfer limit. Your money has not left your account."
      },
      "4444": {
        "code": "CBS_TIMEOUT",
        "message": "Our banking system did not respond in time. Your money has not left your account."
      }
    }
  },
  "bills": {
    "minAmount": 500,
    "meterMinAmount": 1000,
    "notFoundEndsWith": "000",
    "categories": [
      {
        "id": "tv",
        "name": "TV & Internet",
        "icon": "tv",
        "fee": 590
      },
      {
        "id": "utilities",
        "name": "Electricity & Water",
        "icon": "zap",
        "fee": 1180
      },
      {
        "id": "government",
        "name": "Government payments",
        "icon": "shieldCheck",
        "fee": 1180
      },
      {
        "id": "telecom",
        "name": "Airtime",
        "icon": "airtime",
        "fee": 236
      },
      {
        "id": "investment",
        "name": "Investment & Pension",
        "icon": "chart",
        "fee": 1180
      },
      {
        "id": "education",
        "name": "Education",
        "icon": "school",
        "fee": 1180
      }
    ],
    "billers": [
      {
        "id": "dstv",
        "category": "tv",
        "name": "DStv",
        "icon": "dish",
        "lookup": "smartcard",
        "refLabel": "Smartcard number"
      },
      {
        "id": "azam-tv",
        "category": "tv",
        "name": "Azam TV",
        "icon": "tv",
        "lookup": "smartcard",
        "refLabel": "Smartcard number"
      },
      {
        "id": "startimes",
        "category": "tv",
        "name": "StarTimes",
        "icon": "star",
        "lookup": "smartcard",
        "refLabel": "Smartcard number"
      },
      {
        "id": "zuku",
        "category": "tv",
        "name": "Zuku",
        "icon": "wifi",
        "lookup": "smartcard",
        "refLabel": "Account number"
      },
      {
        "id": "luku",
        "category": "utilities",
        "name": "LUKU",
        "icon": "zap",
        "lookup": "meter",
        "refLabel": "Meter number",
        "fee": 590
      },
      {
        "id": "tanesco",
        "category": "utilities",
        "name": "TANESCO",
        "icon": "plug",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "dawasa",
        "category": "utilities",
        "name": "DAWASA",
        "icon": "droplet",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "duwasa",
        "category": "utilities",
        "name": "DUWASA",
        "icon": "tap",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "gepg",
        "category": "government",
        "name": "GePG",
        "icon": "shieldCheck",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "tra",
        "category": "government",
        "name": "TRA",
        "icon": "bills",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "traffic",
        "category": "government",
        "name": "Traffic fines",
        "icon": "car",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "immigration",
        "category": "government",
        "name": "Immigration",
        "icon": "passport",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "vodacom",
        "category": "telecom",
        "name": "Vodacom",
        "icon": "airtime",
        "lookup": "phone",
        "refLabel": "Phone number"
      },
      {
        "id": "airtel",
        "category": "telecom",
        "name": "Airtel",
        "icon": "airtime",
        "lookup": "phone",
        "refLabel": "Phone number"
      },
      {
        "id": "yas",
        "category": "telecom",
        "name": "Yas",
        "icon": "airtime",
        "lookup": "phone",
        "refLabel": "Phone number"
      },
      {
        "id": "halotel",
        "category": "telecom",
        "name": "Halotel",
        "icon": "airtime",
        "lookup": "phone",
        "refLabel": "Phone number"
      },
      {
        "id": "utt-amis",
        "category": "investment",
        "name": "UTT AMIS",
        "icon": "chart",
        "lookup": "investor",
        "refLabel": "Investor number"
      },
      {
        "id": "nssf",
        "category": "investment",
        "name": "NSSF",
        "icon": "umbrella",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "psssf",
        "category": "investment",
        "name": "PSSSF",
        "icon": "umbrella",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "nhif",
        "category": "investment",
        "name": "NHIF",
        "icon": "health",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "heslb",
        "category": "education",
        "name": "HESLB",
        "icon": "school",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "necta",
        "category": "education",
        "name": "NECTA",
        "icon": "certificate",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "veta",
        "category": "education",
        "name": "VETA",
        "icon": "tools",
        "lookup": "control",
        "refLabel": "Control number"
      },
      {
        "id": "school-fees",
        "category": "education",
        "name": "School fees",
        "icon": "school",
        "lookup": "control",
        "refLabel": "Control number"
      }
    ],
    "formats": {
      "control": {
        "pattern": "^99\\d{10}$",
        "message": "A control number has 12 digits and starts with 99.",
        "placeholder": "e.g. 991234567890",
        "max": 12
      },
      "meter": {
        "pattern": "^\\d{11,13}$",
        "message": "A meter number has 11 to 13 digits.",
        "placeholder": "e.g. 04212345678",
        "max": 13
      },
      "smartcard": {
        "pattern": "^\\d{10,11}$",
        "message": "A smartcard number has 10 or 11 digits.",
        "placeholder": "e.g. 7023456789",
        "max": 11
      },
      "investor": {
        "pattern": "^[A-Z]{2}\\d{5,10}$",
        "message": "An investor number looks like UT0011063.",
        "placeholder": "e.g. UT0011063",
        "max": 12
      },
      "phone": {
        "pattern": "^(0|255)[67]\\d{8}$",
        "message": "Enter a phone number like 0754 123 678.",
        "placeholder": "e.g. 0754 123 678",
        "max": 12
      }
    },
    "lookups": {
      "control": {
        "991234567890": {
          "payer": "Jackson Mushi",
          "description": "DAWASA water bill · September 2026",
          "amount": 45600,
          "option": "PARTIAL",
          "expiry": "2026-10-31"
        },
        "994120123456": {
          "payer": "Jackson Mushi",
          "description": "TRA · Motor vehicle licence T 123 ABC",
          "amount": 250000,
          "option": "PARTIAL",
          "expiry": "2026-11-15"
        },
        "993300987654": {
          "payer": "Jackson Mushi",
          "description": "Traffic fine · Over-speeding, Morogoro Rd",
          "amount": 30000,
          "option": "PARTIAL",
          "expiry": "2026-10-20"
        },
        "995500112233": {
          "payer": "Amina Jackson",
          "description": "HESLB · Loan repayment",
          "amount": 120000,
          "option": "PARTIAL",
          "expiry": "2026-12-31"
        },
        "996600445566": {
          "payer": "Jackson Mushi",
          "description": "Immigration · Passport application fee",
          "amount": 150000,
          "option": "EXACT",
          "expiry": "2026-11-01"
        }
      },
      "meter": {
        "04212345678": {
          "customer": "Jackson Mushi",
          "address": "Mikocheni B, Dar es Salaam",
          "tariff": "D1 Domestic"
        }
      },
      "smartcard": {
        "1234567890": {
          "customer": "Jackson Mushi",
          "package": "Azam Play",
          "amount": 28000
        },
        "7023456789": {
          "customer": "Jackson Mushi",
          "package": "DStv Compact",
          "amount": 82000
        }
      },
      "investor": {
        "UT0011063": {
          "customer": "Jackson Mushi",
          "fund": "Umoja Fund"
        }
      }
    },
    "favourites": [
      {
        "biller": "luku",
        "ref": "04212345678",
        "nickname": "Home LUKU"
      },
      {
        "biller": "dstv",
        "ref": "1234567890",
        "nickname": "Home DStv"
      }
    ],
    "recent": [
      {
        "biller": "luku",
        "ref": "04212345678",
        "name": "Home LUKU",
        "amount": 20590,
        "when": "Yesterday"
      },
      {
        "biller": "vodacom",
        "ref": "0754123678",
        "name": "My number",
        "amount": 5000,
        "when": "Today"
      },
      {
        "biller": "tra",
        "ref": "994120123456",
        "name": "Motor vehicle licence",
        "amount": 250000,
        "when": "3 Oct"
      },
      {
        "biller": "traffic",
        "ref": "993300987654",
        "name": "Traffic fine",
        "amount": 30000,
        "when": "28 Sep"
      },
      {
        "biller": "dstv",
        "ref": "7023456789",
        "name": "DStv subscription",
        "amount": 25000,
        "when": "12 Sep"
      },
      {
        "biller": "heslb",
        "ref": "995500112233",
        "name": "Loan repayment",
        "amount": 120000,
        "when": "1 Oct"
      }
    ]
  },
  "cards": [
    {
      "id": "card_world",
      "accountId": "acc_savings",
      "number": "5273750000001381",
      "expiry": "06/28",
      "holder": "JACKSON MUSHI",
      "product": "EXIM MC WORLD",
      "tier": "WORLD",
      "design": "world",
      "type": "DEBIT CARD",
      "currency": "TZS",
      "status": "ACTIVE"
    },
    {
      "id": "card_plat",
      "accountId": "acc_current",
      "number": "5273750000005870",
      "expiry": "09/27",
      "holder": "JACKSON MUSHI",
      "product": "EXIM MC PLATINUM",
      "tier": "PLATINUM",
      "design": "platinum",
      "type": "DEBIT CARD",
      "currency": "TZS",
      "status": "ACTIVE"
    },
    {
      "id": "card_credit",
      "number": "5199310000007719",
      "expiry": "03/28",
      "holder": "JACKSON MUSHI",
      "product": "EXIM MC GOLD CREDIT",
      "tier": "CREDIT",
      "design": "gold",
      "type": "CREDIT CARD",
      "currency": "TZS",
      "status": "ACTIVE",
      "limit": 500000,
      "available": 385400
    },
    {
      "id": "card_prepaid",
      "number": "5355020000002266",
      "expiry": "08/27",
      "holder": "JACKSON MUSHI",
      "product": "EXIM MC PREPAID",
      "tier": "PREPAID",
      "design": "teal",
      "type": "PREPAID CARD",
      "currency": "TZS",
      "status": "ACTIVE",
      "balance": 85400
    },
    {
      "id": "card_usd",
      "accountId": "acc_usd",
      "number": "5273760000004402",
      "expiry": "11/29",
      "holder": "JACKSON MUSHI",
      "product": "EXIM MC WORLD USD",
      "tier": "WORLD",
      "design": "navy",
      "type": "DEBIT CARD",
      "currency": "USD",
      "status": "INACTIVE"
    }
  ],
  "bundles": {
    "categories": {
      "TIPS": {
        "label": "Transfers to banks & wallets",
        "short": "transfers",
        "code": "CDNDTP",
        "fee": 1180,
        "icon": "bank"
      },
      "UTIL": {
        "label": "Bill payments",
        "short": "bills",
        "code": "UTLBIL",
        "fee": 590,
        "icon": "bills"
      },
      "TISS": {
        "label": "TISS transfers",
        "short": "TISS",
        "code": "TISSOT",
        "fee": 11800,
        "icon": "transfer"
      },
      "GEPG": {
        "label": "Government payments",
        "short": "GePG",
        "code": "GEPGCH",
        "fee": 1180,
        "icon": "shieldCheck"
      }
    },
    "catalogue": [
      {
        "bund_id": 1,
        "bund_name": "Exim Lite",
        "freq": "D",
        "price": 1000,
        "validity_days": 1,
        "benefits": [
          {
            "category": "TIPS",
            "unlimited": false,
            "count": 3
          },
          {
            "category": "UTIL",
            "unlimited": false,
            "count": 2
          }
        ]
      },
      {
        "bund_id": 2,
        "bund_name": "Exim Plus",
        "freq": "W",
        "price": 5000,
        "validity_days": 7,
        "benefits": [
          {
            "category": "TIPS",
            "unlimited": false,
            "count": 10
          },
          {
            "category": "UTIL",
            "unlimited": true
          },
          {
            "category": "TISS",
            "unlimited": false,
            "count": 1
          }
        ]
      },
      {
        "bund_id": 3,
        "bund_name": "Exim Max",
        "freq": "M",
        "price": 15000,
        "validity_days": 30,
        "benefits": [
          {
            "category": "TIPS",
            "unlimited": false,
            "count": 40
          },
          {
            "category": "UTIL",
            "unlimited": true
          },
          {
            "category": "TISS",
            "unlimited": false,
            "count": 4
          },
          {
            "category": "GEPG",
            "unlimited": true
          }
        ]
      }
    ]
  }
};
