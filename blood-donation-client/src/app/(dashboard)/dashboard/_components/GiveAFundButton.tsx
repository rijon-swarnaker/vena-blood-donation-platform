
"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { authClient } from "@/lib/auth-client";
import DonationButton from "./DonationButton";


const GiveAFundButtonPage = () => {
  const [open, setOpen] = useState(false);

  const { data: session, isPending } = authClient.useSession();

  const user = session?.user;

  return (
    <>
      <Button
        type="button"
        title="Give a fund"
        onClick={() => setOpen(true)}
        className="h-11 rounded-full bg-[#081A30] px-5 text-white hover:bg-[#B80C30] dark:bg-[#B80C30] dark:hover:bg-red-500"
      >
        <Plus aria-hidden="true" />
        Give a fund
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              Give a Fund
            </DialogTitle>

            <DialogDescription>
              Your contribution can help save lives.
            </DialogDescription>
          </DialogHeader>

          {isPending ? (
            <div className="py-6 text-center">
              Checking your account...
            </div>
          ) : user ? (
            <DonationButton
              user={{
                id: user.id,
                name: user.name,
                email: user.email,
              }}
            />
          ) : (
            <div className="space-y-4 py-4 text-center">
              <p className="text-sm text-muted-foreground">
                Please login to contribute to the fund.
              </p>

              <Button
                type="button"
                onClick={() => {
                  setOpen(false);
                  window.location.href = "/login";
                }}
                className="w-full rounded-full bg-[#081A30] text-white hover:bg-[#B80C30]"
              >
                Login to Continue
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default GiveAFundButtonPage;
