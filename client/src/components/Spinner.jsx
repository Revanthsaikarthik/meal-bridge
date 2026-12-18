import React from "react";
import PropTypes from "prop-types";
import "../styles/Spinner.css";
const Spinner = ({ 
  size = "3rem", 
  color = "#0d6efd", 
  text = "Loading...", 
  showText = true,
  variant = "border",
  thickness = "2px",
  speed = "0.75s"
}) => {
  
  const renderSpinner = () => {
    switch (variant) {
      case "dots":
        return (
          <div className="dots-spinner" style={{ width: size, height: size }}>
            {[...Array(3)].map((_, i) => (
              <div 
                key={i}
                className="dot"
                style={{ 
                  backgroundColor: color,
                  animationDelay: `${i * 0.15}s`
                }}
              />
            ))}
          </div>
        );
      
      case "pulse":
        return (
          <div 
            className="pulse-spinner"
            style={{ 
              width: size, 
              height: size, 
              backgroundColor: color 
            }}
          />
        );
      
      case "gradient":
        return (
          <div 
            className="gradient-spinner"
            style={{ 
              width: size, 
              height: size,
              border: `${thickness} solid transparent`,
              borderImage: `conic-gradient(from 0deg, ${color}, transparent 70%) 1`,
            }}
          />
        );
      
      default: // border
        return (
          <div
            className="spinner-border enhanced"
            role="status"
            style={{ 
              width: size, 
              height: size, 
              borderColor: color, 
              borderRightColor: "transparent",
              borderWidth: thickness,
              animationDuration: speed
            }}
          />
        );
    }
  };

  return (
    <div
      className="spinner-container fade-in"
      aria-busy="true"
      aria-live="polite"
      style={{ minHeight: size }}
    >
      <div className="spinner-content">
        {renderSpinner()}
        {showText && (
          <span className="spinner-text" style={{ color, marginLeft: "1rem" }}>
            {text}
          </span>
        )}
      </div>
    </div>
  );
};

Spinner.propTypes = {
  size: PropTypes.string,
  color: PropTypes.string,
  text: PropTypes.string,
  showText: PropTypes.bool,
  variant: PropTypes.oneOf(["border", "dots", "pulse", "gradient"]),
  thickness: PropTypes.string,
  speed: PropTypes.string,
};

export default Spinner;