import { useState, useRef, useEffect } from "react"; 
import {
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";

import CustomPhoneInput from "../components/CustomPhoneInput";
import CustomCountrySelect from "../components/CustomCountrySelect";
import CustomStateSelect from "../components/CustomStateSelect"; 
import { US_STATES } from "../data/usStates"; 
import { COUNTRY_CODES } from "../data/countries";
import { ADDRESS_RULES } from "../data/addressRulesRequired";
import { DateTime } from "luxon";

export default function SubscribeForm() {
  const stripe = useStripe();
  const elements = useElements();

  // First month class track selection
  const [selectedTrack, setSelectedTrack] = useState("");
const [learningFormat, setLearningFormat] = useState("");

const maxClasses = 2;

// pricing depends on selected learning format
const perClassPrice =
  learningFormat === "Online" ? 17.5 : 22.5;

const regularMonthlyPrice =
  learningFormat === "Online" ? 35 : 45;

// optional: second month discount
const discountedSecondMonth = (
  regularMonthlyPrice * 0.8
).toFixed(2);

  const today = DateTime.now().setZone("America/Chicago"); // Dallas CT
  const year = today.year;
const month = today.month - 1; // if you need 0-based like JS Date

  // --- NEW: Fetch vacation days from Google Sheets ---
  const [vacationDays, setVacationDays] = useState([]);

// Helper: ordinal suffix (1st, 2nd, 3rd, etc.)
const getOrdinal = (n) => {
  const s = ["th", "st", "nd", "rd"],
        v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

const formatClassDates = (remaining, dates) => {
  if (remaining === 0) return "No class opportunities remain this month.";

  const opportunityText = remaining === 1
    ? "1 class opportunity remains this month."
    : `${remaining} class opportunities remain this month.`;

  let dateText = "";
  if (dates.length === 1) {
    dateText = ` The date option is ${dates[0]}.`;
  } else if (dates.length === 2) {
    const [firstMonth, firstDay] = dates[0].split(" ");
    const [, secondDay] = dates[1].split(" ");
    dateText = ` The date options are ${firstMonth} ${firstDay} and ${secondDay}.`;
  } else if (dates.length > 2) {
    const allButLastDays = dates.slice(0, -1).map((d, i) =>
      i === 0 ? d : d.split(" ")[1]
    );
    const lastDay = dates[dates.length - 1].split(" ")[1];
    dateText = ` The date options are ${allButLastDays.join(", ")}, and ${lastDay}.`;
  }

  // Always return a single string; no forced line breaks
  return opportunityText + dateText;
};

const getClassDates = (track) => {
  const isTuesday = track === "Tuesday";

  const weekday = isTuesday ? 2 : 6; // Luxon: Mon=1..Sun=7
  const cutoffHour = isTuesday ? 20 : 12; // 8 PM Tue, 12 PM Sat
  const cutoffMinute = 0;

  // ✅ Force Central Time for cutoff accuracy
  const now = DateTime.now().setZone("America/Chicago");

  let currentDate = now.startOf("month");
  const dates = [];

  while (currentDate.month === now.month) {
    if (currentDate.weekday === weekday) {
      const cutoffTime = currentDate.set({
        hour: cutoffHour,
        minute: cutoffMinute,
        second: 0,
      });

      const isPastDay = currentDate < now.startOf("day");
      const isTodayPastCutoff =
        currentDate.hasSame(now, "day") && now >= cutoffTime;

      if (!isPastDay && !isTodayPastCutoff) {
        const isVacation = vacationDays.some((v) =>
          v.hasSame(currentDate, "day")
        );

        if (!isVacation) {
          dates.push(
            `${currentDate.toFormat("MMMM")} ${getOrdinal(currentDate.day)}`
          );
        }
      }
    }

    currentDate = currentDate.plus({ days: 1 });
  }

  return dates;
};

const tuesdayDates = getClassDates("Tuesday");
const saturdayDates = getClassDates("Saturday");

const tuesdayRemaining = tuesdayDates.length;
const saturdayRemaining = saturdayDates.length;

const SquareCheck = ({ selected }) => (
  <span
    style={{
      width: 16,
      height: 16,
      borderRadius: 3,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: selected ? "#ff9900" : "#fff",
      border: selected ? "none" : "1px solid #999",
      flexShrink: 0,
      boxSizing: "border-box",
    }}
  >
    {selected && (
      <svg
        width="12"
        height="10"
        viewBox="0 0 12 10"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M1 5L4.5 9L11 1"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )}
  </span>
);

// Coupon code
const [couponCode, setCouponCode] = useState("");
const [couponError, setCouponError] = useState("");
const [couponApplied, setCouponApplied] = useState(false);

useEffect(() => {
  if (learningFormat && fieldErrors.selectedTrack) {
    setFieldErrors((prev) => ({
      ...prev,
      selectedTrack: null,
    }));
  }
}, [learningFormat]);

  useEffect(() => {
  const fetchVacationDays = async () => {
    try {
      const res = await fetch("/api/getVacationDays");
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const data = await res.json();
      console.log("Vacation days fetched:", data);

      if (data.vacationDays && Array.isArray(data.vacationDays)) {
        setVacationDays(
          data.vacationDays.map(d => DateTime.fromISO(d)) // <-- use Luxon
        );
      } else {
        console.warn("Unexpected vacationDays format:", data);
        setVacationDays([]);
      }
    } catch (err) {
      console.error("Failed to fetch vacation days:", err);
      setVacationDays([]);
    }
  };

  fetchVacationDays();
}, []);

  // Calculate remaining classes excluding vacation days
 const getRemainingClasses = (dayOfWeek, cutoffHour, cutoffMinute) => {
  let count = 0;

  // Start from today in Dallas time
  let currentDate = today;

  // If the cutoff for today has passed, start from tomorrow
  const cutoffToday = currentDate.set({ hour: cutoffHour, minute: cutoffMinute, second: 0, millisecond: 0 });
  if (cutoffToday <= currentDate) {
    currentDate = currentDate.plus({ days: 1 });
  }

  // Loop until end of month or maxClasses
  while (currentDate.month === today.month && count < maxClasses) {
    if (currentDate.weekday % 7 === dayOfWeek) { // Luxon weekday: Mon=1 ... Sun=7
      const isVacation = vacationDays.some(
  (v) => v.hasSame(currentDate, "day") // <-- works because both are Luxon DateTime
);

      if (!isVacation) {
        count++;
      }
    }

    currentDate = currentDate.plus({ days: 1 });
  }

  return count;
};

  // Contact info
  const [email, setEmail] = useState("");
  const [contactName, setContactName] = useState("");

  // Phone info
  const [phoneValue, setPhoneValue] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("US");

  // Billing info
  const [billingName, setBillingName] = useState("");
  const [billingCountry, setBillingCountry] = useState("US");
  const [neighborhood, setNeighborhood] = useState("");

  // ✅ Hidden address fields
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateValue, setStateValue] = useState("");
  const [postalValue, setPostalValue] = useState("");
  const [addressLine2, setAddressLine2] = useState("");

  // Terms & messages
  const [termsChecked, setTermsChecked] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Loading state
  const [loading, setLoading] = useState(false);

  // Validation errors
  const [fieldErrors, setFieldErrors] = useState({});

  // Stripe card errors
  const [cardNumberError, setCardNumberError] = useState("");
  const [cardExpiryError, setCardExpiryError] = useState("");
  const [cardCvcError, setCardCvcError] = useState("");

  // Stripe card completion flags
  const [cardNumberComplete, setCardNumberComplete] = useState(false);
  const [cardExpiryComplete, setCardExpiryComplete] = useState(false);
  const [cardCvcComplete, setCardCvcComplete] = useState(false);

  // --- Rest of your helper constants and functions remain unchanged ---
  const sectionTitleStyle = { fontSize: "14px", fontWeight: 600, margin: 0, marginBottom: "8px" };
  const sectionBodyStyle = { marginBottom: "20px" };

  const REGION_KEYS = [
    "state","province","county","parish","oblast","department","prefecture","emirate",
    "governate","district","area","island","townland","villageortownship","suburb",
    "suburborcity","townorcity","dosi"
  ];

  const REGION_LABELS = {
    state: "State",
    province: "Province",
    county: "County",
    parish: "Parish",
    oblast: "Oblast",
    department: "Department",
    prefecture: "Prefecture",
    emirate: "Emirate",
    governate: "Governate",
    district: "District",
    area: "Area",
    island: "Island",
    townland: "Townland",
    villageortownship: "Village or township",
    suburb: "Suburb",
    suburborcity: "Suburb or city",
    townorcity: "Town or city",
    dosi: "Do Si"
  };

  const POSTAL_KEYS = ["postalcode", "zip", "eircode", "cedex", "pin"];
  const POSTAL_LABELS = {
    postalcode: "Postal code",
    zip: "ZIP",
    eircode: "Eircode",
    cedex: "CEDEX",
    pin: "PIN",
  };

  // Map field names from ADDRESS_RULES to your component state
const FIELD_STATE_MAP = {
  line1: addressLine1,
  line2: addressLine2,
  neighborhood,
  city,
  state: stateValue,
  province: stateValue,
  county: stateValue,
  parish: stateValue,
  oblast: stateValue,
  department: stateValue,
  prefecture: stateValue,
  emirate: stateValue,
  governate: stateValue,
  district: stateValue,
  area: stateValue,
  island: stateValue,
  townland: stateValue,
  villageortownship: stateValue,
  suburb: stateValue,
  suburborcity: stateValue,
  townorcity: stateValue,
  dosi: stateValue,
  postalcode: postalValue,
  zip: postalValue,
  eircode: postalValue,
  cedex: postalValue,
  pin: postalValue,
  country: billingCountry,
};

  const getFieldLabel = (key) => {
  const lower = key.toLowerCase();

  if (REGION_LABELS[lower]) return REGION_LABELS[lower];
  if (POSTAL_LABELS[lower]) return POSTAL_LABELS[lower];

  if (lower === "line1") return "Address line 1";
  if (lower === "line2") return "Address line 2";
  if (lower === "city") return "City";
  if (lower === "phone") return "Phone number";
  if (lower === "billingcountry") return "Country";

  return lower.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase());
};

const getRequiredFields = (country) => {
  const rules = ADDRESS_RULES[country] || ADDRESS_RULES.US;
  return new Set(
    (rules.fields || [])
      .filter(f => typeof f === "string" && f.startsWith("!"))
      .map(f => f.replace(/^!/, "").toLowerCase()) // normalize to lowercase
  );
};


  const activeFields = ADDRESS_RULES[billingCountry]?.fields || ADDRESS_RULES["US"].fields;

  const formatNumber = (value, placeholder) => {
    const digits = value.replace(/\D/g, "");
    let formatted = "";
    let index = 0;
    for (let i = 0; i < placeholder.length; i++) {
      if (index >= digits.length) break;
      if (/\d/.test(placeholder[i])) {
        formatted += digits[index++];
      } else {
        formatted += placeholder[i];
      }
    }
    return formatted;
  };

  const requiredFields = getRequiredFields(billingCountry);

  const inputBase = {
    width: "100%",
    padding: "12px 14px",
    border: "none",
    fontSize: "16px",
    fontFamily: "Montserrat, sans-serif",
    outline: "none",
    boxSizing: "border-box",
    color: "#0b5394",
    background: "transparent",
  };

  const invalidInput = {
    borderColor: "#d6469d",
  };

  const errorText = {
    color: "#d6469d",
    fontSize: "12px",
    padding: "4px 14px 8px",
  };

  const groupBox = {
    border: "1px solid #d0d5dd",
    borderRadius: "12px",
    overflow: "hidden",
    marginBottom: "20px",
    background: "#ffffff",
    boxShadow: "0px 2px 4px rgba(0,0,0,0.05)",
  };

  // ✅ Keep this
const validateForm = (form) => {
  const errors = {};
  const elements = Array.from(form.elements);

  // ─────────────────────────────────────
  // Check class track selection FIRST
  // ─────────────────────────────────────
  if (!selectedTrack) {
    errors.selectedTrack = "First month class track is required.";
  }

if (!learningFormat) {
  errors.learningFormat =
    "Learning format is required.";
}

  // ─────────────────────────────────────
  // Get required fields for the selected country
  // ─────────────────────────────────────
  const rules = ADDRESS_RULES[billingCountry] || ADDRESS_RULES["US"];
  const requiredFields = new Set(
    (rules.fields || [])
      .filter(f => typeof f === "string" && f.startsWith("!"))
      .map(f => f.replace(/^!/, "").toLowerCase())
  );

  // ─────────────────────────────────────
  // Native required inputs (email, card name, etc.)
  // ─────────────────────────────────────
  for (const el of elements) {
    if (!el.name || !el.required) continue;
    if (!el.checkValidity()) {
      errors[el.name] = `${getFieldLabel(el.name)} is required.`;
    }
  }

  // ───────────────────────────────────── 
// Dynamic billing address validation
// ─────────────────────────────────────
requiredFields.forEach((field) => {
  let value = "";

  // Map field keys to their corresponding state variables
  if (field === "line1") value = addressLine1;
  else if (field === "line2") value = addressLine2;
  else if (field === "neighborhood") value = neighborhood;
  else if (field === "city") value = city;
  else if (REGION_KEYS.includes(field)) value = stateValue; // CustomStateSelect uses stateValue
  else if (POSTAL_KEYS.includes(field)) value = postalValue;
  else if (field === "country") value = billingCountry;

  // If empty, set error using the field name as the key
  if (!value || value.trim() === "") {
    // For CustomStateSelect, error key must be 'state' (or match the field name)
    const errorKey = REGION_KEYS.includes(field)
      ? field // This ensures 'state' key is used for CustomStateSelect
      : field;

    errors[errorKey] = `${getFieldLabel(field)} is required.`;
  }
});

  // ─────────────────────────────────────
  // Contact info
  // ─────────────────────────────────────
  if (!contactName || contactName.trim() === "") {
    errors.contactName = "Full name is required.";
  }

  // Name on card
  if (!billingName || billingName.trim() === "") {
    errors.billingName = "Full name on card is required.";
  }

  // ─────────────────────────────────────
  // Phone validation
  // ─────────────────────────────────────
  if (!phoneValue || phoneValue.trim() === "") {
    errors.phoneValue = "Phone number is required.";
  }

  // ─────────────────────────────────────
  // Stripe card fields
  // ─────────────────────────────────────
  if (cardNumberError || !cardNumberComplete) {
    errors.cardNumber = cardNumberError || "Card number is required.";
  }
  if (cardExpiryError || !cardExpiryComplete) {
    errors.cardExpiry = cardExpiryError || "Expiration is required.";
  }
  if (cardCvcError || !cardCvcComplete) {
    errors.cardCvc = cardCvcError || "CVC is required.";
  }

  // ─────────────────────────────────────
// Purchase terms checkbox
// ─────────────────────────────────────
if (!termsChecked) {
  errors.termsChecked = "Purchase terms checkbox is required.";
}


  // ─────────────────────────────────────
  // Merge errors and scroll to first
  // ─────────────────────────────────────
  setFieldErrors(prev => ({ ...prev, ...errors }));

  if (Object.keys(errors).length > 0) {
    const firstKey = Object.keys(errors)[0];

    // Match field names with your form inputs / state keys
    let firstEl = form.querySelector(`[name="${firstKey}"]`);
    if (!firstEl) {
      // Fallback: try input with placeholder
      firstEl = Array.from(form.querySelectorAll("input")).find(
        (i) => i.placeholder && i.placeholder.toLowerCase().includes(firstKey.replace("Value","").toLowerCase())
      );
    }

    if (firstEl) {
      firstEl.scrollIntoView({ behavior: "smooth", block: "center" });
      firstEl.focus({ preventScroll: true });
    }
    return false;
  }

  return true;
};

const divider = { borderBottom: "1px solid #e5e7eb", margin: 0 };
const vDivider = { width: "1px", background: "#e5e7eb", alignSelf: "stretch", flexShrink: 0 };

const handleApplyCoupon = async () => {
  setCouponError("");

  if (!couponCode.trim()) return;

  if (!email.trim()) {
    setCouponError("Please complete all required fields before applying a coupon.");
    return;
  }

  const codeKey = couponCode.trim().toUpperCase();

  try {
    const res = await fetch("/api/validateCoupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: codeKey,
        email: email.trim(),
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.valid) {
      setCouponError(data.error || "Coupon cannot be applied.");
      setCouponApplied(false);
      return;
    }

    setCouponApplied(true);
  } catch (err) {
    console.error("Error applying coupon:", err);
    setCouponError("Failed to apply coupon. Try again.");
    setCouponApplied(false);
  }
};

// ✅ EDIT: handleSubmit moved OUTSIDE JSX 
const handleSubmit = async (e) => {
  e.preventDefault();
  setErrorMessage("");
  setSuccessMessage("");
  setFieldErrors({});

  if (!validateForm(e.currentTarget)) return;
  if (!stripe || !elements) {
    setErrorMessage("Stripe has not loaded yet.");
    return;
  }

  setLoading(true);

  try {
    const cardElement = elements.getElement(CardNumberElement);
    const phoneForStripe = getFormattedPhoneForStripe();

    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: "card",
      card: cardElement,
      billing_details: { name: billingName, email, phone: phoneForStripe },
    });

    if (error) throw new Error(error.message);

    // First month calculation
    let remainingClasses = selectedTrack === "Tuesday"
      ? Math.min(tuesdayRemaining, maxClasses)
      : Math.min(saturdayRemaining, maxClasses);

    const firstMonthAmount = Math.min(remainingClasses * perClassPrice, maxClasses * perClassPrice);

// Send to backend
const res = await fetch("/api/subscribe", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: contactName,
    email,
    phone: phoneForStripe,
    paymentMethodId: paymentMethod.id,

    learningFormat, // ✅ ADD THIS (IMPORTANT)

    address: {
      line1: addressLine1,
      line2: addressLine2,
      city,
      state: stateValue,
      postal_code: postalValue,
      country: billingCountry,
    },

    selectedTrack,
    firstMonthAmount,

    couponCode: couponCode.trim() || undefined,

    vacationDays: vacationDays.map(d => d.toISO()),
  }),
});

    const data = await res.json();
    if (!res.ok || data.error || !data.success) throw new Error(data.error || "Subscription failed.");

    setSuccessMessage("Subscription successful!");
  } catch (err) {
    console.error(err);
    setErrorMessage(err.message || "Something went wrong.");
  } finally {
    setLoading(false);
  }
};

const getFormattedPhoneForStripe = () => {
  const countryData = COUNTRY_CODES.find(c => c.code === phoneCountry);
  if (!countryData) return phoneValue;

  const digits = phoneValue.replace(/\D/g, "");
  let formatted = "";
  let index = 0;

  for (let i = 0; i < countryData.placeholder.length; i++) {
    if (index >= digits.length) break;
    if (/\d/.test(countryData.placeholder[i])) {
      formatted += digits[index++];
    } else {
      formatted += countryData.placeholder[i];
    }
  }

  return `${countryData.dial} ${formatted}`;
};

const renderAddressFields = () => {
  const rows = [];
  const rules = ADDRESS_RULES[billingCountry] || ADDRESS_RULES["US"];
  const requiredFields = new Set(
    (rules.fields || [])
      .filter(f => typeof f === "string" && f.startsWith("!"))
      .map(f => f.replace(/^!/, "").toLowerCase())
  );

  const handleChange = (field, setter) => (e) => {
    setter(e.target.value);
    if (e.target.value.trim() !== "") {
      setFieldErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const getLabel = (field) => {
    const lower = field.toLowerCase();
    if (lower === "line1") return "Address line 1";
    if (lower === "line2") return "Address line 2";
    if (lower === "neighborhood") return "Neighborhood";
    if (lower === "city") return "City";
    if (lower === "suburborcity") return "Suburb or City";
    if (lower === "island") return "Island";
    if (lower === "country") return "Country";
    if (POSTAL_KEYS.includes(lower)) return POSTAL_LABELS[lower] || lower;
    if (REGION_KEYS.includes(lower)) return REGION_LABELS[lower] || lower;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  };

  const getValueSetter = (key) => {
    if (key === "line1") return [addressLine1, setAddressLine1];
    if (key === "line2") return [addressLine2, setAddressLine2];
    if (key === "neighborhood") return [neighborhood, setNeighborhood];
    if (key === "city") return [city, setCity];
    if (REGION_KEYS.includes(key)) return [stateValue, setStateValue];
    if (POSTAL_KEYS.includes(key)) return [postalValue, setPostalValue];
    if (key === "country") return [billingCountry, setBillingCountry];
    return ["", () => {}];
  };

  const lastIndex = activeFields.length - 1;

  for (let i = 0; i < activeFields.length; i++) {
    const raw = activeFields[i];
    const key = raw.replace(/^!/, "").toLowerCase();
    const isPostal = POSTAL_KEYS.includes(key);

    let isLastRow = i === lastIndex;

    // Handle city + postal code pairs
    if (i + 1 < activeFields.length) {
      const nextKey = activeFields[i + 1].replace(/^!/, "").toLowerCase();
      const nextIsPostal = POSTAL_KEYS.includes(nextKey);
      const isPair = (key === "city" && nextIsPostal) || (isPostal && nextKey === "city");
      if (isPair) {
        const [firstVal, firstSet] = getValueSetter(key);
        const [secondVal, secondSet] = getValueSetter(nextKey);

        rows.push(
          <div
            key={`${key}-${nextKey}`}
            style={{
              display: "flex",
              borderBottom: isLastRow ? "none" : "1px solid #e0e0e0",
              background: "white",
              alignItems: "stretch",
            }}
          >
            {/* First input */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative" }}>
              {(key === "state" || key === "region") && billingCountry === "US" ? (
                <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
                  <CustomStateSelect
                    value={firstVal}
                    onChange={(val) => {
                      firstSet(val);
                      if (val.trim() !== "") setFieldErrors(prev => ({ ...prev, [key]: undefined }));
                    }}
                    onBlur={() => {
                      if (!firstVal) setFieldErrors(prev => ({ ...prev, [key]: `${getLabel(key)} is required.` }));
                    }}
                    placeholder="State"
                    style={{ ...inputBase, border: "none" }}
                  />
                  {fieldErrors[key] && <div style={{ ...errorText, marginTop: "4px" }}>{fieldErrors[key]}</div>}
                </div>
              ) : (
                <input
                  type="text"
                  name={key}
                  placeholder={getLabel(key)}
                  value={firstVal}
                  onChange={handleChange(key, firstSet)}
                  required={requiredFields.has(key)}
                  style={{ ...inputBase, border: "none" }}
                />
              )}
              {fieldErrors[key] && !(key === "state" || key === "region") && <div style={errorText}>{fieldErrors[key]}</div>}
            </div>

            <div style={{ width: "1px", background: "#e5e7eb" }} />

            {/* Second input */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative" }}>
              <input
                type="text"
                name={nextKey}
                placeholder={getLabel(nextKey)}
                value={secondVal}
                onChange={handleChange(nextKey, secondSet)}
                required={requiredFields.has(nextKey)}
                style={{ ...inputBase, border: "none" }}
              />
              {fieldErrors[nextKey] && <div style={errorText}>{`${getLabel(nextKey)} is required.`}</div>}
            </div>
          </div>
        );
        i++;
        continue;
      }
    }

    if (key === "country") continue;

    const [val, setter] = getValueSetter(key);

    // Single row US state dropdown
    if ((key === "state" || key === "region") && billingCountry === "US") {
      rows.push(
        <div key={key} style={{ borderBottom: isLastRow ? "none" : "1px solid #e0e0e0", display: "flex", flexDirection: "column", position: "relative" }}>
          <CustomStateSelect
            value={val}
            onChange={(val) => {
              setter(val);
              if (val.trim() !== "") setFieldErrors(prev => ({ ...prev, [key]: undefined }));
            }}
            onBlur={() => {
              if (!val) setFieldErrors(prev => ({ ...prev, [key]: `${getLabel(key)} is required.` }));
            }}
            placeholder="State"
            style={{ ...inputBase, border: "none" }}
          />
          {fieldErrors[key] && <div style={{ ...errorText, marginTop: "4px" }}>{fieldErrors[key]}</div>}
        </div>
      );
      continue;
    }

    // Default text input
    rows.push(
      <div key={key} style={{ borderBottom: isLastRow ? "none" : "1px solid #e0e0e0" }}>
        <input
          type="text"
          name={key}
          placeholder={getLabel(key)}
          value={val}
          onChange={handleChange(key, setter)}
          required={requiredFields.has(key)}
          style={{ ...inputBase, border: "none" }}
        />
        {fieldErrors[key] && <div style={errorText}>{`${getLabel(key)} is required.`}</div>}
      </div>
    );
  }

  return rows;
};

  return (
  <div className="subscribe-form-wrapper">
{/* HEADER / TITLE */}
<div style={{ textAlign: "center", marginBottom: "24px" }}>

  {/* Main Title */}
  <div
    style={{
      fontSize: "24px",
      fontWeight: 800,
      fontFamily: '"Montserrat", sans-serif',
      textTransform: "uppercase",
      marginBottom: "4px",
      lineHeight: "1.2",
    }}
  >
    SUBSCRIBE TO <span className="break-mobile"></span>MONTHLY MEMBERSHIP
  </div>

  {/* Subtitle */}
  <div
    style={{
      fontSize: "20px",
      fontWeight: 700,
      color: "#d6469d",
      marginBottom: "8px",
    }}
  >
    2 Group Classes
  </div>

  {/* Divider */}
  <div
    style={{
      height: "4px",
      backgroundColor: "#0b5394",
      borderRadius: "2px",
      width: "calc(100% - 32px)", // aligns with padding below
      margin: "0 auto 8px auto",
    }}
  />

  {/* Pricing */}
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      width: "100%",
      padding: "0 16px",
      boxSizing: "border-box",
      fontSize: "18px",
      fontWeight: 600,
    }}
  >
    <div>In-Studio - $45</div>
    <div>Online - $35</div>
  </div>

  <style jsx>{`
    .break-mobile {
      display: none;
    }

    @media (max-width: 768px) {
      .break-mobile {
        display: block;
      }
    }
  `}</style>

</div>

    <form onSubmit={handleSubmit} noValidate>
  {/* CONTACT DETAILS */} 
<h3 style={sectionTitleStyle}>Contact details</h3>
<div style={groupBox}>
  {/* Email */}
  <div style={divider}>
    <input
      type="email"
      name="email"
      placeholder="email@example.com"
      value={email}
      onChange={(e) => {
        setEmail(e.target.value);
        if (e.target.value.trim() !== "") {
          setFieldErrors((p) => ({ ...p, email: undefined }));
        }
      }}
      required
      style={{
        ...inputBase,
        borderColor: fieldErrors.email ? "#d6469d" : inputBase.borderColor,
      }}
    />
    {fieldErrors.email && (
      <div style={{ color: "#d6469d", fontSize: "12px", padding: "4px 14px" }}>
        {fieldErrors.email}
      </div>
    )}
  </div>

  {/* Full Name */}
  <div style={divider}>
    <input
      type="text"
      name="contactName"
      placeholder="Full name"
      value={contactName}
      onChange={(e) => {
        setContactName(e.target.value);
        if (e.target.value.trim() !== "") {
          setFieldErrors((p) => ({ ...p, contactName: undefined }));
        }
      }}
      required
      style={{
        ...inputBase,
        borderColor: fieldErrors.contactName ? "#d6469d" : inputBase.borderColor,
      }}
    />
    {fieldErrors.contactName && (
      <div style={{ color: "#d6469d", fontSize: "12px", padding: "4px 14px" }}>
        {fieldErrors.contactName}
      </div>
    )}
  </div>

  {/* Phone + Country */}
  <div style={{ position: "relative", margin: "0", padding: "0" }}>
    <CustomPhoneInput
      country={phoneCountry}
      onCountryChange={(val) => {
        setPhoneCountry(val);
        const digits = phoneValue.replace(/\D/g, "");
        const expectedDigits = COUNTRY_CODES.find(c => c.code === val)?.placeholder.replace(/\D/g, "").length || 0;
        if (digits.length === expectedDigits) {
          setFieldErrors((prev) => ({ ...prev, phoneValue: undefined }));
        }
      }}
      value={phoneValue}
      onChange={(val) => {
        setPhoneValue(val);
        const digits = val.replace(/\D/g, "");
        const expectedDigits = COUNTRY_CODES.find(c => c.code === phoneCountry)?.placeholder.replace(/\D/g, "").length || 0;
        if (digits.length === expectedDigits) {
          setFieldErrors((prev) => ({ ...prev, phoneValue: undefined }));
        }
      }}
      style={{
        borderColor: fieldErrors.phoneValue ? "#d6469d" : "#d0d5dd",
      }}
    />

    {/* Phone error */}
    {fieldErrors.phoneValue && (
      <div style={{ color: "#d6469d", fontSize: "12px", padding: "4px 14px 8px" }}>
        {fieldErrors.phoneValue}
      </div>
    )}

    {/* 🔒 Hidden native input for browser validation */}
    <input
      type="text"
      tabIndex={-1}
      autoComplete="off"
      required
      value={phoneValue || ""}
      onChange={() => {}}
      style={{
        position: "absolute",
        opacity: 0,
        height: 0,
        pointerEvents: "none",
      }}
    />
  </div>
</div>


{/* CARD INFORMATION */}
<h3 style={sectionTitleStyle}>Card information</h3>
<div style={groupBox}>
  {/* Name on card */}
  <div style={divider}>
    <input
      type="text"
      name="billingName"
      placeholder="Full name on card"
      value={billingName}
      onChange={(e) => {
        setBillingName(e.target.value);
        if (e.target.value.trim() !== "") {
          setFieldErrors((p) => ({ ...p, billingName: undefined }));
        }
      }}
      required
      style={{
        ...inputBase,
        borderColor: fieldErrors.billingName ? "#d6469d" : inputBase.borderColor,
      }}
    />
    {fieldErrors.billingName && (
      <div style={{ color: "#d6469d", fontSize: "12px", paddingLeft: "14px", paddingTop: "4px", paddingBottom: "8px" }}>
        {fieldErrors.billingName}
      </div>
    )}
  </div>

  {/* Card Number */}
  <div style={divider}>
    <div
      style={{
        ...inputBase,
        borderColor: fieldErrors.cardNumber ? "#d6469d" : inputBase.borderColor,
        height: "44px",
      }}
    >
      <CardNumberElement
        options={{
          placeholder: "1234 1234 1234 1234",
          style: {
            base: {
              fontFamily: '"Montserrat", sans-serif',
              fontSize: "16px",
              color: "#0b5394",
              "::placeholder": { color: "#5a82b0" },
              padding: "0 14px",
              height: "44px",
            },
            invalid: { color: "#d6469d" },
          },
        }}
        onChange={(e) => {
          setCardNumberError(e.error ? e.error.message : "");
          setCardNumberComplete(e.complete);
          if (e.complete) {
            setFieldErrors((p) => ({ ...p, cardNumber: undefined }));
          }
        }}
      />
    </div>
    {fieldErrors.cardNumber && (
      <div style={{ color: "#d6469d", fontSize: "12px", paddingLeft: "14px", paddingTop: "4px", paddingBottom: "8px" }}>
        {fieldErrors.cardNumber}
      </div>
    )}
  </div>

  {/* Expiration & CVC */}
  <div style={{ display: "flex" }}>
    {/* Expiration */}
    <div style={{ flex: 1, paddingRight: "7px" }}>
      <div
        style={{
          ...inputBase,
          borderColor: fieldErrors.cardExpiry ? "#d6469d" : inputBase.borderColor,
          height: "44px",
        }}
      >
        <CardExpiryElement
          options={{
            placeholder: "MM / YY",
            style: {
              base: {
                fontFamily: '"Montserrat", sans-serif',
                fontSize: "16px",
                color: "#0b5394",
                "::placeholder": { color: "#5a82b0" },
                padding: "0 14px",
                height: "44px",
              },
              invalid: { color: "#d6469d" },
            },
          }}
          onChange={(e) => {
            setCardExpiryError(e.error ? e.error.message : "");
            setCardExpiryComplete(e.complete);
            if (e.complete) {
              setFieldErrors((p) => ({ ...p, cardExpiry: undefined }));
            }
          }}
        />
      </div>
      {fieldErrors.cardExpiry && (
        <div style={{ color: "#d6469d", fontSize: "12px", paddingLeft: "14px", paddingTop: "4px", paddingBottom: "8px" }}>
          {fieldErrors.cardExpiry}
        </div>
      )}
    </div>

    <div style={vDivider} />

    {/* CVC */}
    <div style={{ flex: 1, paddingLeft: "7px" }}>
      <div
        style={{
          ...inputBase,
          borderColor: fieldErrors.cardCvc ? "#d6469d" : inputBase.borderColor,
          height: "44px",
        }}
      >
        <CardCvcElement
          options={{
            placeholder: "CVC",
            style: {
              base: {
                fontFamily: '"Montserrat", sans-serif',
                fontSize: "16px",
                color: "#0b5394",
                "::placeholder": { color: "#5a82b0" },
                padding: "0 14px",
                height: "44px",
              },
              invalid: { color: "#d6469d" },
            },
          }}
          onChange={(e) => {
            setCardCvcError(e.error ? e.error.message : "");
            setCardCvcComplete(e.complete);
            if (e.complete) {
              setFieldErrors((p) => ({ ...p, cardCvc: undefined }));
            }
          }}
        />
      </div>
      {fieldErrors.cardCvc && (
        <div style={{ color: "#d6469d", fontSize: "12px", paddingLeft: "14px", paddingTop: "4px", paddingBottom: "8px" }}>
          {fieldErrors.cardCvc}
        </div>
      )}
    </div>
  </div>
</div>

  {/* BILLING ADDRESS */}
<h3 style={sectionTitleStyle}>Billing address</h3>
<div style={groupBox}>
  <div style={divider}>
    <div style={{ position: "relative" }}>
      <CustomCountrySelect
        value={billingCountry}
        onChange={(val) => {
          setBillingCountry(val);
          setStateValue("");
          setPostalValue("");
          setNeighborhood("");
          if (val) {
            setFieldErrors((p) => ({ ...p, billingCountry: undefined })); // clear error on selection
          }
        }}
      />
      {/* 🔒 Native required input for browser validation */}
      <input
        type="text"
        name="billingCountry"
        value={billingCountry}
        required
        onChange={(e) => {
          setBillingCountry(e.target.value);
          if (e.target.value.trim() !== "") {
            setFieldErrors((p) => ({ ...p, billingCountry: undefined }));
          }
        }}
        tabIndex={-1}
        style={{
          position: "absolute",
          opacity: 0,
          pointerEvents: "none",
          height: 0,
        }}
      />
    </div>
    {fieldErrors.billingCountry && (
      <div
        style={{
          color: "#d6469d",
          fontSize: "12px",
          padding: "4px 14px 8px",
        }}
      >
        {fieldErrors.billingCountry}
      </div>
    )}
  </div>

  {/* Dynamic address fields */}
  {renderAddressFields({
    onFieldChange: (field, value) => {
      switch (field) {
        case "addressLine1":
          setAddressLine1(value);
          if (value.trim() !== "")
            setFieldErrors((p) => ({ ...p, addressLine1: undefined }));
          break;
        case "city":
          setCity(value);
          if (value.trim() !== "")
            setFieldErrors((p) => ({ ...p, city: undefined }));
          break;
        case "stateValue":
          setStateValue(value);
          if (value.trim() !== "")
            setFieldErrors((p) => ({ ...p, stateValue: undefined }));
          break;
        case "postalValue":
          setPostalValue(value);
          if (value.trim() !== "")
            setFieldErrors((p) => ({ ...p, postalValue: undefined }));
          break;
        case "neighborhood":
          setNeighborhood(value);
          if (value.trim() !== "")
            setFieldErrors((p) => ({ ...p, neighborhood: undefined }));
          break;
        default:
          break;
      }
    },
  })}

  {/* Hidden inputs for browser autofill & native validation */}
  <div style={{ position: "relative", width: 0, height: 0, overflow: "hidden" }}>
    {/* Address Line 1 */}
    {requiredFields.has("line1") && (
      <input
        type="text"
        required
        value={addressLine1}
        onChange={(e) => setAddressLine1(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{
          position: "absolute",
          opacity: 0,
          height: 0,
          pointerEvents: "none",
        }}
      />
    )}

    {/* Address Line 2 */}
    {requiredFields.has("line2") && (
      <input
        type="text"
        required
        value={addressLine2}
        onChange={(e) => setAddressLine2(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{
          position: "absolute",
          opacity: 0,
          height: 0,
          pointerEvents: "none",
        }}
      />
    )}

    {/* Neighborhood */}
    {requiredFields.has("neighborhood") && (
      <input
        type="text"
        required
        value={neighborhood}
        onChange={(e) => setNeighborhood(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{
          position: "absolute",
          opacity: 0,
          height: 0,
          pointerEvents: "none",
        }}
      />
    )}

    {/* City */}
    {requiredFields.has("city") && (
      <input
        type="text"
        required
        value={city}
        onChange={(e) => setCity(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{
          position: "absolute",
          opacity: 0,
          height: 0,
          pointerEvents: "none",
        }}
      />
    )}

    {/* State / Province / Other region variants */}
    {REGION_KEYS.filter((key) => requiredFields.has(key)).map((key) => (
      <input
        key={key}
        type="text"
        required
        value={stateValue}
        onChange={(e) => setStateValue(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{
          position: "absolute",
          opacity: 0,
          height: 0,
          pointerEvents: "none",
        }}
      />
    ))}

    {/* Postal code / ZIP / Eircode / PIN variants */}
    {POSTAL_KEYS.filter((key) => requiredFields.has(key)).map((key) => (
      <input
        key={key}
        type="text"
        required
        value={postalValue}
        onChange={(e) => setPostalValue(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{
          position: "absolute",
          opacity: 0,
          height: 0,
          pointerEvents: "none",
        }}
      />
    ))}

    {/* Country */}
    {requiredFields.has("country") && (
      <input
        type="text"
        required
        value={billingCountry}
        onChange={() => {}}
        tabIndex={-1}
        autoComplete="off"
        style={{
          position: "absolute",
          opacity: 0,
          height: 0,
          pointerEvents: "none",
        }}
      />
    )}
  </div>
</div>

{/* COUPON CODE */}
<h3 style={sectionTitleStyle}>Apply coupon code</h3>
<div style={groupBox}>
  <div style={{ position: "relative", borderBottom: "none" }}>
    <input
      type="text"
      name="couponCode"
      placeholder="COUPONCODE"
      value={couponCode}
      onChange={(e) => {
        const upperValue = e.target.value.toUpperCase().trimStart();

        setCouponCode(upperValue);

        // ✅ Immediately remove red error when typing
        if (couponError) {
          setCouponError("");
        }

        // ✅ If they change the code after applying, remove applied state
        if (couponApplied) {
          setCouponApplied(false);
        }

        // ✅ If field becomes empty, ensure applied is false
        if (upperValue.trim() === "") {
          setCouponApplied(false);
        }
      }}
      style={{
        ...inputBase,
        color: couponCode ? "#0b5394" : "#5a82b0",
        paddingRight: "100px",
      }}
    />

    {/* APPLY button (always visible, lighter orange when applied) */}
    {couponCode.trim() && (
      <button
        type="button"
        onClick={handleApplyCoupon}
        style={{
          position: "absolute",
          fontFamily: "'Montserrat', sans-serif",
          right: "10px",
          top: "8px",
          backgroundColor: couponApplied ? "#ffcc80" : "#ff9900",
          color: "#fff",
          border: "none",
          borderRadius: "6px",
          padding: "6px 12px",
          cursor: "pointer",
          fontWeight: 600,
          zIndex: 1,
        }}
      >
        APPLY
      </button>
    )}

    {/* Success message */}
    {couponApplied && (
      <div style={{ color: "#ff9900", fontSize: "12px", padding: "4px 14px 8px" }}>
        20% off coupon applied!
      </div>
    )}

    {/* Error message */}
    {couponError && (
      <div style={{ color: "#d6469d", fontSize: "12px", padding: "4px 14px 8px" }}>
        {couponError}
      </div>
    )}
  </div>
</div>

{/* LEARNING FORMAT SELECTION */}
<h3 style={sectionTitleStyle}>Select learning format</h3>

<div style={{ marginBottom: "20px" }}>
  {(() => {
    const labelStyle = {
      fontSize: "13px",
      display: "flex",
      flexDirection: "column",
      gap: "4px",
      marginBottom: "12px",
    };

    const optionRowStyle = {
      display: "flex",
      alignItems: "center",
      gap: "8px",
    };

    return (
      <>
        {/* In-Studio Option */}
        <label style={labelStyle}>
          <div
            style={optionRowStyle}
            onClick={() => {
              setLearningFormat("In-Studio");
              setFieldErrors((prev) => ({
                ...prev,
                learningFormat: null,
              }));
            }}
          >
            <input
              type="radio"
              name="learningFormat"
              value="In-Studio"
              checked={learningFormat === "In-Studio"}
              required
              readOnly
              tabIndex={-1}
              style={{
                position: "fixed",
                left: "-9999px",
                top: "-9999px",
              }}
            />

            <SquareCheck selected={learningFormat === "In-Studio"} />
            <span>In-Studio (Dallas, TX, USA)</span>
          </div>
        </label>

        {/* Online Option */}
        <label style={labelStyle}>
          <div
            style={optionRowStyle}
            onClick={() => {
              setLearningFormat("Online");
              setFieldErrors((prev) => ({
                ...prev,
                learningFormat: null,
              }));
            }}
          >
            <input
              type="radio"
              name="learningFormat"
              value="Online"
              checked={learningFormat === "Online"}
              required
              readOnly
              tabIndex={-1}
              style={{
                position: "fixed",
                left: "-9999px",
                top: "-9999px",
              }}
            />

            <SquareCheck selected={learningFormat === "Online"} />
            <span>Online (Live via Zoom)</span>
          </div>
        </label>

        {fieldErrors.learningFormat && (
          <div
            style={{
              color: "#d6469d",
              fontSize: "12px",
              marginTop: "4px",
            }}
          >
            Learning format is required.
          </div>
        )}
      </>
    );
  })()}
</div>

{/* CLASS TRACK SELECTION */}
<h3 style={sectionTitleStyle}>Select first month class track</h3>

<div style={{ marginBottom: "20px" }}>
  {(() => {
    const maxClasses = 2;

    const perClassPrice =
      learningFormat === "Online" ? 17.5 : 22.5;

    const regularMonthlyPrice =
      learningFormat === "Online" ? 35 : 45;

    const formatOpportunityText = (count) =>
      `${count} class opportunit${count === 1 ? "y" : "ies"} ${
        count === 1 ? "remains" : "remain"
      } this month.`;

    const firstMonthTotal =
      selectedTrack === "Tuesday"
        ? tuesdayRemaining * perClassPrice
        : selectedTrack === "Saturday"
        ? saturdayRemaining * perClassPrice
        : 0;

    const infoStyle = {
  fontSize: "13px",
  color: "#0B5394",
  marginTop: "4px",
  marginLeft: "24px",
  lineHeight: "1.4",
  textDecoration: "underline",
  fontWeight: 550,
  fontStyle: "italic"
};

    const labelStyle = {
      fontSize: "13px",
      display: "flex",
      flexDirection: "column",
      gap: "4px",
      marginBottom: "12px",
    };

    const optionRowStyle = {
      display: "flex",
      alignItems: "center",
      gap: "8px",
    };

    const squareBaseStyle = {
      width: "16px",
      height: "16px",
      border: "1px solid #999",
      borderRadius: "3px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      backgroundColor: "#fff",
      cursor: "pointer",
      boxSizing: "border-box",
    };

    const renderSquare = (isSelected) => (
      <span
        style={{
          ...squareBaseStyle,
          borderColor: isSelected ? "#ff9900" : "#999",
          backgroundColor: isSelected ? "#ff9900" : "#fff",
        }}
      >
        {isSelected && (
          <svg width="12" height="10" viewBox="0 0 12 10">
            <path
              d="M1 5L4.5 9L11 1"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
    );

    return (
      <>
        {/* Tuesday Option */}
        <label style={labelStyle}>
          <div
            style={optionRowStyle}
            onClick={() => {
              if (!learningFormat) {
                setFieldErrors((prev) => ({
                  ...prev,
                  selectedTrack:
                    "Please select your learning format before class track.",
                }));
                return;
              }

              setSelectedTrack("Tuesday");
              setFieldErrors((prev) => ({ ...prev, selectedTrack: null }));
            }}
          >
            <input
              type="radio"
              name="selectedTrack"
              value="Tuesday"
              checked={selectedTrack === "Tuesday"}
              required
              readOnly
              tabIndex={-1}
              style={{
                position: "fixed",
                left: "-9999px",
                top: "-9999px",
              }}
            />

            <SquareCheck selected={selectedTrack === "Tuesday"} />
            <span>Tuesdays (Absolute Beginner, 7 PM CT)</span>
          </div>

          {selectedTrack === "Tuesday" && (
            <div style={infoStyle} className="infoResponsive">
              <span>
                {tuesdayRemaining === 0
                  ? `0 class opportunities remain this month. The first month payment will be $${Math.min(
                      firstMonthTotal,
                      regularMonthlyPrice
                    ).toFixed(2)}.`
                  : (() => {
                      const cappedRemaining = Math.min(
                        tuesdayRemaining,
                        maxClasses
                      );
                      const isFullMonth =
                        cappedRemaining === maxClasses;

                      const cappedFirstMonth = Math.min(
                        firstMonthTotal,
                        regularMonthlyPrice
                      );

                      return `${formatClassDates(
                        cappedRemaining,
                        tuesdayDates
                      )} ${isFullMonth ? "The" : "The prorated"} first month payment will be $${cappedFirstMonth.toFixed(
                        2
                      )}.`;
                    })()}

                {couponApplied && (
                  <>
                    {" "}The discounted second month payment will be $
                    {(regularMonthlyPrice * 0.8).toFixed(2)}.
                  </>
                )}
              </span>
            </div>
          )}
        </label>

        {/* Saturday Option */}
        <label style={labelStyle}>
          <div
            style={optionRowStyle}
            onClick={() => {
              if (!learningFormat) {
                setFieldErrors((prev) => ({
                  ...prev,
                  selectedTrack:
                    "Please select your learning format before class track.",
                }));
                return;
              }

              setSelectedTrack("Saturday");
              setFieldErrors((prev) => ({ ...prev, selectedTrack: null }));
            }}
          >
            <input
              type="radio"
              name="selectedTrack"
              value="Saturday"
              checked={selectedTrack === "Saturday"}
              required
              readOnly
              tabIndex={-1}
              style={{
                position: "fixed",
                left: "-9999px",
                top: "-9999px",
              }}
            />

            <SquareCheck selected={selectedTrack === "Saturday"} />
            <span>Saturdays (Mixed Level, 11 AM CT)</span>
          </div>

          {selectedTrack === "Saturday" && (
            <div style={infoStyle} className="infoResponsive">
              <span>
                {saturdayRemaining === 0
                  ? `0 class opportunities remain this month. The first month payment will be $${Math.min(
                      firstMonthTotal,
                      regularMonthlyPrice
                    ).toFixed(2)}.`
                  : (() => {
                      const cappedRemaining = Math.min(
                        saturdayRemaining,
                        maxClasses
                      );
                      const isFullMonth =
                        cappedRemaining === maxClasses;

                      const cappedFirstMonth = Math.min(
                        firstMonthTotal,
                        regularMonthlyPrice
                      );

                      return `${formatClassDates(
                        cappedRemaining,
                        saturdayDates
                      )} ${isFullMonth ? "The" : "The prorated"} first month payment will be $${cappedFirstMonth.toFixed(
                        2
                      )}.`;
                    })()}

                {couponApplied && (
                  <>
                    {" "}The discounted second month payment will be $
                    {(regularMonthlyPrice * 0.8).toFixed(2)}.
                  </>
                )}
              </span>
            </div>
          )}
        </label>

        {fieldErrors.selectedTrack && (
          <div
            style={{ color: "#d6469d", fontSize: "12px", marginTop: "4px" }}
          >
            {fieldErrors.selectedTrack}
          </div>
        )}

        <style jsx>{`
          @media (max-width: 400px) {
            .infoResponsive {
              display: flex;
              flex-direction: column;
            }
          }
          .infoResponsive span {
            display: inline;
          }
        `}</style>
      </>
    );
  })()}
</div>

{/* PURCHASE TERMS */}
<h3 style={{ ...sectionTitleStyle, marginBottom: "8px" }}>Purchase terms</h3>

<ul
  style={{
    fontSize: "13px",
    paddingLeft: "18px",
    marginTop: "0 px",   // pulls the list up to visually match
    marginBottom: "20px",
    lineHeight: "1.4",
    listStyleType: "disc",
    paddingTop: 0,
    paddingBottom: 0,
  }}
>
  <li style={{ marginBottom: "6px" }}>
  The first month payment is <span style={{ fontWeight: 600 }}>prorated based on the remaining class opportunities</span> in the current calendar month of your selected class track.
</li>
<li style={{ marginBottom: "6px" }}>
    As an example, if 1 class opportunity remains in your selected class track at checkout, then you are purchasing 1 class, and <span style={{ fontWeight: 600 }}>only 1 class may be attended</span> in the first calendar month of the membership.
  </li>
<li style={{ marginBottom: "6px" }}>
  <span style={{ fontWeight: 600 }}>Recurring billing</span> occurs on the <span style={{ fontWeight: 600 }}>1st of each month</span>.
</li>
<li style={{ marginBottom: "6px" }}>
  Classes must be <span style={{ fontWeight: 600 }}>used within the calendar month</span> in which they are purchased.
</li>
<li style={{ marginBottom: "6px" }}>
  <span style={{ fontWeight: 600 }}>Unused classes expire</span> at the end of the month and do not roll over.
</li>
<li style={{ marginBottom: "6px" }}>
  <span style={{ fontWeight: 600 }}>All sales are final and non-transferable</span>. No refunds, credits, or exchanges.
</li>
<li>
  Memberships <span style={{ fontWeight: 600 }}>auto-renew unless canceled before the next billing date</span> via the <span style={{ fontWeight: 600 }}>Stripe Customer Portal</span>.
</li>
</ul>


{/* Custom Checkbox */}
<label
  style={{
    fontSize: "13px",
    display: "flex",
    gap: "8px",
    alignItems: "center",
    marginBottom: "20px",
    cursor: "pointer",
    userSelect: "none",
  }}
>
  {/* Hidden native checkbox */}
  <input
  type="checkbox"
  checked={termsChecked}
  onChange={(e) => {
    setTermsChecked(e.target.checked);
    if (e.target.checked) {
      setFieldErrors((p) => ({ ...p, termsChecked: undefined }));
    }
  }}
  style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
/>


  {/* Custom square */}
  <span
  style={{
    width: "16px",
    height: "16px",
    borderRadius: "3px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: termsChecked ? "#ff9900" : "#fff", // orange when checked
    border: termsChecked ? "none" : "1px solid #999",   // <-- remove border when filled
    transition: "background 0.2s, border 0.2s",
    flexShrink: 0,
    boxSizing: "border-box",
    outline: "none", // remove any focus outline
  }}
>
  {termsChecked && (
    <svg
      width="12"
      height="10"
      viewBox="0 0 12 10"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M1 5L4.5 9L11 1"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )}
</span>

  {/* Label text */}
  <span>I have read and agree to the purchase terms.</span>
</label>

{fieldErrors.termsChecked && (
  <div
    style={{
      color: "#d6469d",
      fontSize: "12px",
      marginTop: "-10px", // keeps it tight to checkbox
      marginBottom: "12px",
    }}
  >
    {fieldErrors.termsChecked}
  </div>
)}

{/* PAY BUTTON */}
<button
  type="submit"
  disabled={loading || successMessage || !stripe || !elements}
  style={{
    width: "100%",
    padding: "16px",
    background: successMessage ? "#ffcc80" : "#ff9900",
    color: successMessage ? "#ffffff" : "white",
    border: "none",
    borderRadius: "10px",
    fontSize: "16px",
    fontWeight: 700,
    textTransform: "uppercase",
    cursor: loading || successMessage ? "not-allowed" : "pointer",
    fontFamily: "Montserrat, sans-serif",
    transition: "all 0.3s ease",
    boxShadow: successMessage
      ? "0 4px 15px rgba(0,0,0,0.1)"
      : "0 4px 10px rgba(0,0,0,0.1)",
    wordBreak: "break-word",
    whiteSpace: "normal",
    lineHeight: "1.2",
  }}
>
  {loading
    ? "PROCESSING…"
    : successMessage
    ? "SUBSCRIPTION SUCCESSFUL!"
    : selectedTrack
    ? (() => {
        const perClassPrice =
          learningFormat === "Online" ? 17.5 : 22.5;

        const remaining =
          selectedTrack === "Tuesday"
            ? tuesdayRemaining
            : saturdayRemaining;

        const cappedRemaining = Math.min(remaining, maxClasses);

        let firstMonthAmount =
          Math.max(0, cappedRemaining * perClassPrice);

        if (isNaN(firstMonthAmount)) firstMonthAmount = 0;

        const displayAmount =
          firstMonthAmount === 0
            ? "0.00"
            : firstMonthAmount.toFixed(2);

        return `PAY $${displayAmount} & SUBSCRIBE`;
      })()
    : "PAY & SUBSCRIBE"}
</button>

</form>
  </div>
);
}

