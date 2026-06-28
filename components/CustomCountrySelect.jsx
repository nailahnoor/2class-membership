import { Listbox } from "@headlessui/react";         
import { useState, useMemo, useRef, Fragment, useEffect } from "react";
import { createPortal } from "react-dom";
import { ADDRESS_RULES } from "../data/addressRules";

export default function CustomCountrySelect({ value, onChange, placeholder = "Select country" }) {
  const [search, setSearch] = useState("");
  const safeValue = value ?? "";
  const buttonRef = useRef(null);
  const wrapperRef = useRef(null);
  const [portalContainer, setPortalContainer] = useState(null);

  const countries = useMemo(
    () =>
      Object.entries(ADDRESS_RULES).map(([code, data]) => ({
        code,
        name: data.name,
      })),
    []
  );

  const filtered = useMemo(() => {
    if (!search) return countries;
    return countries.filter((c) =>
      c.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, countries]);

  useEffect(() => {
    setPortalContainer(document.body);
  }, []);

  const truncateMobile = (text, maxLength = 25) => {
    if (typeof window !== "undefined" && window.innerWidth <= 768) {
      return text.length > maxLength ? text.slice(0, maxLength) + "…" : text;
    }
    return text;
  };

  const inputBase = {
    width: "100%",
    padding: "0 16px",
    fontSize: "16px",
    fontFamily: "Montserrat, sans-serif",
    outline: "none",
    boxSizing: "border-box",
    color: "#0b5394", // selected country text color
    background: "transparent",
    border: "none",
    WebkitTextSizeAdjust: "100%",
    height: "48px",
    display: "flex",
    alignItems: "center",
  };

  // Colors from state dropdown
  const BLUE_LIGHTEST = "#e6f7ff";   // dropdown background
  const BLUE_LIGHT = "#d0f0ff";      // search field background
  const BLUE_HOVER = "#b8e7ff";      // option hover
  const TEXT_DARK = "#0b5394";       // text

  return (
    <div ref={wrapperRef} style={{ position: "relative", width: "100%" }}>
      <Listbox value={safeValue} onChange={onChange} as={Fragment}>
        {({ open }) => (
          <>
            <input type="text" name="address-level1" value={safeValue} readOnly style={{ display: "none" }} />

            <Listbox.Button
              ref={buttonRef}
              style={{
                ...inputBase,
                justifyContent: "space-between",
                cursor: "pointer",
                borderRadius: "0 0 12px 12px",
                background: "white",
                lineHeight: 1.4,
                color: safeValue ? TEXT_DARK : "#0b539488", // dark blue if selected, lighter if placeholder
              }}
            >
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                  paddingRight: "8px",
                }}
              >
                {safeValue
                  ? truncateMobile(countries.find((c) => c.code === safeValue)?.name ?? safeValue)
                  : placeholder}
              </div>

              <span
                style={{
                  display: "inline-block",
                  width: "24px",
                  height: "12px",
                  backgroundImage: 'url("/drop-down-arrow-4.svg")',
                  backgroundRepeat: "no-repeat",
                  backgroundSize: "contain",
                  flexShrink: 0,
                }}
              />
            </Listbox.Button>

            {open &&
              portalContainer &&
              buttonRef.current &&
              wrapperRef.current &&
              createPortal(
                (() => {
                  const totalHeight = filtered.length * 44 + 44;
                  const dropdownHeight = Math.min(totalHeight, 220);

                  return (
                    <Listbox.Options
                      modal={false}
                      style={{
                        position: "absolute",
                        top: buttonRef.current.getBoundingClientRect().bottom + window.scrollY,
                        left: wrapperRef.current.getBoundingClientRect().left + window.scrollX,
                        width: wrapperRef.current.offsetWidth,
                        maxHeight: dropdownHeight,
                        overflowY: "auto",
                        background: BLUE_LIGHTEST,
                        border: "1px solid #cbd5e1",
                        borderRadius: "0 0 12px 12px", // bottom corners rounded
                        boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                        zIndex: 1000,
                      }}
                    >
                      {/* Sticky search bar */}
                      <div
                        style={{
                          position: "sticky",
                          top: 0,
                          background: BLUE_LIGHT,
                          zIndex: 10,
                          transform: "translateZ(0)",
                          borderBottom: "1px solid #cbd5e1",
                        }}
                      >
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search countries..."
                          autoComplete="off"
                          className="country-search-input"
                          style={{
                            width: "100%",
                            padding: "12px 16px",
                            fontSize: "16px",
                            fontFamily: "Montserrat, sans-serif",
                            background: BLUE_LIGHT,
                            border: "none",
                            outline: "none",
                            boxShadow: "none",
                            color: TEXT_DARK, // typed text color
                          }}
                        />
                      </div>

                      {filtered.length > 0 ? (
                        filtered.map((c) => (
                          <Listbox.Option key={c.code} value={c.code}>
                            {({ active, selected }) => (
                              <div
                                style={{
                                  padding: "12px 16px",
                                  background: active ? BLUE_HOVER : BLUE_LIGHTEST,
                                  cursor: "pointer",
                                  fontSize: "16px",
                                  fontWeight: selected ? 600 : 400,
                                  color: TEXT_DARK,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  textAlign: "left",
                                  borderBottom: "1px solid #cbd5e1",
                                }}
                              >
                                {c.name}
                              </div>
                            )}
                          </Listbox.Option>
                        ))
                      ) : (
                        <div
                          style={{
                            padding: "12px 16px",
                            color: `${TEXT_DARK}88`,
                            fontSize: "16px",
                            textAlign: "left",
                          }}
                        >
                          No results
                        </div>
                      )}
                    </Listbox.Options>
                  );
                })(),
                portalContainer
              )}

          </>
        )}
      </Listbox>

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
