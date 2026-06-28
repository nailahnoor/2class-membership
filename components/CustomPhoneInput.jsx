import { useState, useMemo, useRef, useEffect, Fragment } from "react";      
import { Listbox } from "@headlessui/react";
import { createPortal } from "react-dom";
import { COUNTRY_CODES } from "../data/countries";
import ReactCountryFlag from "react-country-flag";

const OPTION_HEIGHT = 44;
const SEARCH_HEIGHT = 44;
const MAX_HEIGHT = 220;

export default function CustomPhoneInput({
  value,
  onChange,
  placeholder = "Enter phone number",
  country,
  onCountryChange,
}) {
  const [search, setSearch] = useState("");
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const inputRef = useRef(null);
  const [portalContainer, setPortalContainer] = useState(null);

  // Portal container for dropdown
  useEffect(() => setPortalContainer(document.body), []);

  // Filter countries by search
  const filteredCountries = useMemo(() => {
    if (!search) return COUNTRY_CODES;
    return COUNTRY_CODES.filter((c) =>
      c.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [search]);

  // Update phone input placeholder based on selected country
  useEffect(() => {
    const countryData = COUNTRY_CODES.find(
      (c) => c.code.toUpperCase() === country?.toUpperCase()
    );
    if (!countryData || !inputRef.current) return;
    inputRef.current.placeholder = countryData.placeholder || "555-555-5555";
  }, [country]);

  // Format phone number
  const handleInput = (e) => {
    const countryData = COUNTRY_CODES.find(
      (c) => c.code.toUpperCase() === country?.toUpperCase()
    );
    if (!countryData?.placeholder) {
      onChange(e.target.value);
      return;
    }
    onChange(formatNumber(e.target.value, countryData.placeholder));
  };

  const formatNumber = (value, placeholder) => {
    const digits = value.replace(/\D/g, "");
    let formatted = "";
    let index = 0;
    for (let i = 0; i < placeholder.length; i++) {
      if (index >= digits.length) break;
      if (/\d/.test(placeholder[i])) formatted += digits[index++];
      else formatted += placeholder[i];
    }
    return formatted;
  };

  // Input base styles
  const inputBase = {
    width: "100%",
    padding: "12px 14px",
    fontSize: "16px",
    fontFamily: "Montserrat, sans-serif",
    outline: "none",
    boxSizing: "border-box",
    color: "#0b5394",
    background: "transparent",
    border: "none",
  };

  // Wrapper for input + country dropdown
  const inputWrapper = {
    display: "flex",
    alignItems: "center",
    position: "relative",
    background: "white",
    borderRadius: "12px",
    overflow: "visible",
  };

  // Soft blue palette (matches state dropdown)
  const BLUE_LIGHTEST = "#e6f7ff"; // dropdown background
  const BLUE_LIGHT = "#d0f0ff";    // search input background
  const BLUE_HOVER = "#b8e7ff";    // hover for options
  const TEXT_DARK = "#0b5394";     // text color

  return (
    <div style={{ position: "relative", width: "100%" }} ref={wrapperRef}>
      <div style={inputWrapper}>
        {/* Country selector */}
        <Listbox value={country} onChange={onCountryChange} as={Fragment}>
          {({ open }) => (
            <>
              <Listbox.Button
                ref={buttonRef}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  padding: "0 10px",
                  fontFamily: "Montserrat, sans-serif",
                  background: "white",
                  color: TEXT_DARK,
                  border: "none",
                  fontSize: "16px",
                  flexShrink: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "center" }}>
                  <ReactCountryFlag
                    countryCode={country?.toUpperCase() || ""}
                    svg
                    style={{ width: "24px", height: "16px", marginRight: "6px" }}
                    title={
                      COUNTRY_CODES.find(
                        (c) => c.code.toUpperCase() === country?.toUpperCase()
                      )?.name
                    }
                  />
                  <span>
                    {
                      COUNTRY_CODES.find(
                        (c) => c.code.toUpperCase() === country?.toUpperCase()
                      )?.dial
                    }
                  </span>
                </div>

                <span
                  style={{
                    display: "inline-block",
                    width: "24px",
                    height: "12px",
                    backgroundImage: 'url("/drop-down-arrow-4.svg")',
                    backgroundRepeat: "no-repeat",
                    backgroundSize: "contain",
                    marginLeft: 8,
                  }}
                />
              </Listbox.Button>

              {open &&
                portalContainer &&
                wrapperRef.current &&
                buttonRef.current &&
                createPortal(
                  (() => {
                    const totalHeight =
                      filteredCountries.length * OPTION_HEIGHT + SEARCH_HEIGHT;
                    const dropdownHeight = Math.min(totalHeight, MAX_HEIGHT);
                    const top =
                      buttonRef.current.getBoundingClientRect().top +
                      window.scrollY -
                      dropdownHeight;

                    return (
                      <Listbox.Options
                        modal={false}
                        style={{
                          position: "absolute",
                          top,
                          left: wrapperRef.current.getBoundingClientRect().left + window.scrollX,
                          width: wrapperRef.current.offsetWidth,
                          height: dropdownHeight,
                          background: BLUE_LIGHTEST,
                          border: "1px solid #cbd5e1",
                          borderRadius: "10px 10px 0 0",
                          overflow: "hidden",
                          zIndex: 1000,
                          boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                          display: "flex",
                          flexDirection: "column",
                        }}
                      >
                        {/* Search input */}
                        <div
                          style={{
                            height: SEARCH_HEIGHT,
                            flexShrink: 0,
                            background: BLUE_LIGHT,
                            borderBottom: "1px solid #cbd5e1",
                            display: "flex",
                            alignItems: "center",
                            padding: "0 4px",
                          }}
                        >
                          <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search country codes..."
                            autoComplete="off"
                            className="country-search-input"
                            style={{
                              width: "100%",
                              padding: "12px 14px",
                              fontSize: "16px",
                              fontFamily: "Montserrat, sans-serif",
                              outline: "none",
                              border: "none",
                              boxShadow: "none",
                              backgroundColor: BLUE_LIGHT,
                              color: TEXT_DARK,
                            }}
                          />
                        </div>

                        {/* Scrollable options */}
                        <div
                          style={{
                            flex: 1,
                            overflowY: totalHeight > MAX_HEIGHT ? "auto" : "hidden",
                          }}
                        >
                          {filteredCountries.length > 0 ? (
                            filteredCountries.map((c) => (
                              <Listbox.Option key={c.code} value={c.code}>
                                {({ active, selected }) => (
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      padding: "12px 14px",
                                      background: active ? BLUE_HOVER : BLUE_LIGHTEST,
                                      fontWeight: selected ? 600 : 400,
                                      color: TEXT_DARK,
                                      cursor: "pointer",
                                    }}
                                  >
                                    <ReactCountryFlag
                                      countryCode={c.code}
                                      svg
                                      style={{ width: "24px", height: "16px", marginRight: "6px" }}
                                      title={c.name}
                                    />
                                    <span style={{ marginRight: "6px" }}>{c.dial}</span>
                                    <span>{c.name}</span>
                                  </div>
                                )}
                              </Listbox.Option>
                            ))
                          ) : (
                            <div
                              style={{
                                padding: "12px 14px",
                                color: "#9ca3af",
                                fontSize: "16px",
                                textAlign: "left",
                              }}
                            >
                              No results
                            </div>
                          )}
                        </div>
                      </Listbox.Options>
                    );
                  })(),
                  portalContainer
                )}
            </>
          )}
        </Listbox>

        {/* Divider */}
        <div
          style={{
            width: "1px",
            backgroundColor: "#e5e7eb",
            alignSelf: "stretch",
          }}
        />

        {/* Phone input */}
        <input
          ref={inputRef}
          type="tel"
          value={value}
          onChange={handleInput}
          placeholder={placeholder}
          style={{ ...inputBase, flex: 1 }}
        />
      </div>

      {/* Placeholder color for search input */}
      <style>
        {`
          .country-search-input::placeholder {
            color: #0b5394;
            opacity: 1;
          }
        `}
      </style>
    </div>
  );
}
