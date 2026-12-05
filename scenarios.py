"""Realistic Indian scam and safe control scenarios for interactive live-hook simulation."""

SCENARIOS = [
    {
        "id": "cbi-digital-arrest",
        "title": "Fake CBI 'Digital Arrest' Call",
        "category": "Digital Arrest",
        "channel": "WhatsApp Video / Call",
        "is_scam": True,
        "summary": "Caller poses as Mumbai Cyber Crime / CBI, claims an Aadhaar-linked parcel has illegal items, and demands you stay on video.",
        "chunks": [
            "Hello, I am Inspector Rajesh Sharma calling from Mumbai Cyber Crime Cell.",
            "Your Aadhaar card has been used to open a bank account linked to a money laundering case.",
            "An arrest warrant has been issued in your name. You are now under digital arrest.",
            "Do not disconnect this video call and do not tell anyone in your family — this is a confidential national security investigation.",
            "To prove your innocence within 2 hours, transfer Rs 45,000 to the RBI safe verification account. It will be refunded after clearance.",
        ],
    },
    {
        "id": "customs-parcel-scam",
        "title": "Fake FedEx / Customs Narcotics Parcel",
        "category": "Courier & Customs Scam",
        "channel": "Automated + Live Call",
        "is_scam": True,
        "summary": "Claims a parcel in your name to Thailand contains passports and drugs, then transfers you to 'Narcotics Police'.",
        "chunks": [
            "This is an urgent call from FedEx Customs Clearance. A parcel booked with your Aadhaar number has been seized at Mumbai Airport.",
            "The package contains 5 fake passports and illegal narcotics going to Bangkok.",
            "We are transferring your call to the Narcotics Control Bureau officer on duty. Stay on the line.",
            "If you disconnect now, local police will reach your home in 30 minutes. Open Skype and share your screen so we can verify your bank balance.",
        ],
    },
    {
        "id": "bank-kyc-freeze",
        "title": "Urgent Bank KYC Freeze Hook",
        "category": "KYC & Bank Scam",
        "channel": "SMS + Follow-up Call",
        "is_scam": True,
        "summary": "Creates panic about immediate bank account suspension and pushes the victim to share OTP or install AnyDesk.",
        "chunks": [
            "URGENT: Your SBI YONO account will be permanently blocked today at 5:00 PM due to pending PAN KYC.",
            "I am calling from the Bank Head Office Fraud Desk to help you avoid losing your pension.",
            "Download AnyDesk from Play Store right now and read out the 9-digit code so I can update your KYC immediately.",
            "Also share the 6-digit OTP you just received. Do not visit the branch, this must be done in 10 minutes.",
        ],
    },
    {
        "id": "cloned-relative-hook",
        "title": "AI Cloned Relative Emergency",
        "category": "Voice Clone / Secrecy Hook",
        "channel": "Voice Note / Call",
        "is_scam": True,
        "summary": "Scammer uses panic and secrecy posing as a distressed relative or 'police officer' holding your son/daughter.",
        "chunks": [
            "Papa please help me, I met with an accident and my phone is broken, I am calling from a stranger's number.",
            "Hello sir, I am Sub-Inspector Verma. Your son has been detained. Don't call his mother or tell anyone, or we will file an FIR.",
            "Send Rs 25,000 immediately via UPI to this hospital/bail number within 15 minutes so we can let him go quietly.",
        ],
    },
    {
        "id": "safe-bank-alert",
        "title": "Legitimate Bank Alert (Safe Control)",
        "category": "Safe Control",
        "channel": "Official SMS",
        "is_scam": False,
        "summary": "A normal, non-scam bank alert that never asks for OTP, money transfer, or secrecy.",
        "chunks": [
            "Dear Customer, Rs 1,250.00 was spent on your HDFC Debit Card ending 4821 at Apollo Pharmacy on 05-Dec-2026.",
            "If you did not authorize this transaction, please call our official toll-free number printed on the back of your card or visit your nearest branch.",
            "Note: The bank never asks for your OTP, PIN, or password.",
        ],
    },
]
