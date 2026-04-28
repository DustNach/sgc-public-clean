// author: Javier Loncon Barria
import React from 'react';
import { cn } from "@/lib/utils";

interface StepProgressBarProps {
  currentStep: number; // El paso actual (ej: 1, 2, 3...)
  steps: string[];
  onStepClick: (step: number) => void;
}

const StepProgressBar: React.FC<StepProgressBarProps> = ({ currentStep, steps, onStepClick }) => {
  return (
    <div className="flex flex-col">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        
        const isCompleted = stepNumber < currentStep;
        const isActive = stepNumber === currentStep;
        const isUpcoming = stepNumber > currentStep;

        return (
          <div
            key={step}
            className={cn(
              "relative flex items-start",
              // CAMBIO: Espaciado inferior reducido aún más
              index < steps.length - 1 ? "pb-4" : "" // Era pb-8
            )}
          >
            {/* ---- Línea Vertical Conectora ---- */}
            {index < steps.length - 1 && (
              <div
                className={cn(
                  // CAMBIO: Ajustada la posición de la línea
                  "absolute left-2.5 top-2.5 w-0.5 h-full", // Era left-3 top-3
                  isCompleted ? "bg-blue-600" : "bg-gray-300"
                )}
                aria-hidden="true"
              />
            )}

            {/* ---- Círculo y Texto ---- */}
            <div 
              className={cn(
                "flex items-center cursor-pointer",
                "space-x-2" // CAMBIO: Espacio reducido entre círculo y texto (era space-x-3)
              )}
              onClick={() => onStepClick(stepNumber)}
            >
              {/* Círculo */}
              <div
                className={cn(
                  // CAMBIO: Círculo más pequeño
                  "relative w-5 h-5 rounded-full flex items-center justify-center font-bold z-10 text-xs", // Era w-6 h-6
                  isActive && "bg-blue-600 text-white",
                  isCompleted && "bg-blue-600 text-white",
                  isUpcoming && "bg-gray-300 text-gray-600"
                )}
              >
                {stepNumber}
              </div>

              {/* Texto (Label) */}
              <span
                className={cn(
                  // CAMBIO: Texto del label más pequeño
                  "text-xs font-medium", // Era text-sm
                  isActive ? "text-blue-600 font-bold" : "text-gray-700",
                  isCompleted && "text-gray-800",
                  isUpcoming && "text-gray-500"
                )}
              >
                {step}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StepProgressBar;