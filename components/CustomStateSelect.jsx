import { Listbox } from "@headlessui/react";    
import { useState, useMemo, useRef, Fragment, useEffect } from "react";
import { createPortal } from "react-dom";
import { US_STATES } from "../data/usStates";

const OPTION_HEIGHT = 44; // Approx height of one option
const SEARCH_HEIGHT = 44; // Height of search input
const MAX_HEIGHT = 220; // Maximum dropdown height

// Color constants based on 00bbff
const BLUE_LIGHTEST = "#e6f7ff"; // lightest background
const BLUE_LIGHT = "#d0f0ff";    // search bar background
const BLUE_HOVER = "#b8e7ff";    // option hover

export default function CustomStateSelect({ value, onChange, placeholder = "State" }) {
  const [search, setSearch] = useState("");
  const safeValue = value ?? "";
  const buttonRef = useRef(null);
  const wrapperRef = useRef(null);
  const [portalContainer, setPortalContainer] = useState(null);

  useEffect(() => setPortalContainer(document.body), []);

  const filteredStates = useMemo(() => {
    if (!search) return US_STATES;
    return US_STATES.filter((s) =>
      s.toLowerCase().includes(search.toLowerCase())
    );
  }, [search]);

  const inputBase = {
    width: "100%",
    padding: "12px 16px",
    fontSize: "16px",
    fontFamily: "Montserrat, sans-serif",
    outline: "none",
    boxSizing: "border-box",
    color: "#0b5394",
    background: "white",  // ensure white background
    border: "none",
    WebkitTextSizeAdjust: "100%",
    display: "flex",
    alignItems: "center", // vertically center
    justifyContent: "space-between",
    height: "48px",
    cursor: "pointer",
  };

  return (
    <div
      ref={wrapperRef}
      style={{
        position: "relative",
        width: "100%",
        backgroundColor: "white", // wrapper background
        borderRadius: "12px",
      }}
    >
      <Listbox value={safeValue} onChange={onChange} as={Fragment}>
        {({ open }) => (
          <>
            {/* Hidden input for autofill */}
            <input
              type="text"
              name="address-level1"
              value={safeValue}
              readOnly
              style={{ display: "none" }}
            />

            {/* Dropdown button */}
            <Listbox.Button ref={buttonRef} style={inputBase}>
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  display: "inline-block",
                }}
              >
                {safeValue || placeholder}
              </span>

              <span
                style={{
                  display: "inline-block",
                  width: "24px",
                  height: "12px",
                  backgroundImage: 'url("/drop-down-arrow-4.svg")',
                  backgroundRepeat: "no-repeat",
                  backgroundSize: "contain",
                  marginLeft: 8,
                  flexShrink: 0,
                }}
              />
            </Listbox.Button>

            {/* Dropdown options */}
            {open &&
              portalContainer &&
              buttonRef.current &&
              wrapperRef.current &&
              createPortal(
                (() => {
                  const totalHeight =
                    filteredStates.length * OPTION_HEIGHT + SEARCH_HEIGHT;
                  const dropdownHeight = Math.min(totalHeight, MAX_HEIGHT);
                  const top =
                    buttonRef.current.getBoundingClientRect().top +
                    window.scrollY - dropdownHeight; // bottom anchored to top of input

                  return (
                    <Listbox.Options
                      modal={false} // global scroll
                      style={{
                        position: "absolute",
                        top,
                        left:
                          wrapperRef.current.getBoundingClientRect().left +
                          window.scrollX,
                        width: wrapperRef.current.offsetWidth,
                        height: dropdownHeight,
                        background: BLUE_LIGHTEST,
                        border: "1px solid #cbd5e1",
                        borderRadius: "10px 10px 0 0", // top corners rounded, bottom corners square
                        overflow: "hidden",
                        zIndex: 1000,
                        boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      {/* Sticky search bar */}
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
                          placeholder="Search states..."
                          style={{
                            width: "100%",
                            padding: "12px 16px",
                            fontSize: "16px",
                            fontFamily: "Montserrat, sans-serif",
                            outline: "none",
                            border: "none",
                            boxShadow: "none",
                            backgroundColor: BLUE_LIGHT,
                            color: "#0b5394", // typed text color
                          }}
                          className="search-input"
                        />
                      </div>

                      {/* Scrollable options */}
                      <div
                        style={{
                          flex: 1,
                          overflowY:
                            totalHeight > MAX_HEIGHT ? "auto" : "hidden",
                        }}
                      >
                        {filteredStates.length > 0 ? (
                          filteredStates.map((s) => (
                            <Listbox.Option key={s} value={s}>
                              {({ active, selected }) => (
                                <div
                                  style={{
                                    padding: "12px 16px",
                                    background: active ? BLUE_HOVER : BLUE_LIGHTEST,
                                    cursor: "pointer",
                                    fontSize: "16px",
                                    fontWeight: selected ? 600 : 400,
                                    color: "#0b5394",
                                    textAlign: "left",
                                  }}
                                >
                                  {s}
                                </div>
                              )}
                            </Listbox.Option>
                          ))
                        ) : (
                          <div
                            style={{
                              padding: "12px 16px",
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

            <style>
              {`
                .search-input::placeholder {
                  color: #0b5394;
                  opacity: 1;
                }
              `}
            </style>
          </>
        )}
      </Listbox>
    </div>
  );
}
