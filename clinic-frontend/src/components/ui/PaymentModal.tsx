// Payment Modal Removed - No Online Payment System
// Students pay in clinic, not online

import React from 'react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment: any;
  onPaymentComplete: (paymentData: any) => void;
}

// This component is no longer used
const PaymentModal: React.FC<PaymentModalProps> = (props) => {
  return null;
};

export default PaymentModal;
