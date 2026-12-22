
"use client";

import React, { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface DonationUser {
  id: string;
  name: string;
  email: string;
}

interface DonationButtonProps {
  user: DonationUser;
}

const DonationButton = ({ user }: DonationButtonProps) => {
  const [amount, setAmount] = useState("500");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleDonation = async () => {
    try {
      setLoading(true);
      setError("");

      const donationAmount = Number(amount);

      if (
        !Number.isInteger(donationAmount) ||
        donationAmount < 1
      ) {
        setError("Please enter a valid donation amount.");
        return;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/funds/create-checkout-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contributorId: user.id,
            contributorName: user.name,
            contributorEmail: user.email,
            amount: donationAmount,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to create checkout session."
        );
      }

      const checkoutUrl = result.data?.checkoutUrl;

      if (!checkoutUrl) {
        throw new Error("Stripe checkout URL not found.");
      }

      window.location.assign(checkoutUrl);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Logged-in User Information */}
      <div className="rounded-xl border bg-muted/40 p-4">
        <p className="mb-3 text-sm font-medium text-muted-foreground">
          Donor Information
        </p>

        <div className="space-y-2">
          <div className="flex justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              Name
            </span>
            <span className="text-sm font-medium">
              {user.name}
            </span>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              Email
            </span>
            <span className="break-all text-sm font-medium">
              {user.email}
            </span>
          </div>
        </div>
      </div>

      {/* Donation Amount */}
      <div className="space-y-2">
        <label
          htmlFor="donation-amount"
          className="text-sm font-medium"
        >
          Donation Amount (BDT)
        </label>

        <Input
          id="donation-amount"
          type="number"
          min="1"
          step="1"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Enter donation amount"
          disabled={loading}
        />

        <div className="flex flex-wrap gap-2">
          {[100, 500, 1000, 2000].map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => setAmount(String(value))}
            >
              ৳{value}
            </Button>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <p className="text-sm text-red-500">
          {error}
        </p>
      )}

      {/* Donate Button */}
      <Button
        type="button"
        onClick={handleDonation}
        disabled={loading || !amount || Number(amount) < 1}
        className="h-11 w-full rounded-full bg-[#081A30] text-white hover:bg-[#B80C30] dark:bg-[#B80C30] dark:hover:bg-red-500"
      >
        {loading
          ? "Redirecting to Stripe..."
          : `Donate ৳${amount || 0}`}
      </Button>
    </div>
  );
};

export default DonationButton;
