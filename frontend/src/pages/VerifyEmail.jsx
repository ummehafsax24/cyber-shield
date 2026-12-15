/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { ShieldCheck, ShieldAlert, LoaderCircle } from "lucide-react";
import api from "../api/axios";

const VerifyEmail = () => {
  const { token } = useParams();

  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Verifying your email...");
const verificationStarted = useRef(false);
 useEffect(() => {
  const verify = async () => {
    if (verificationStarted.current) return;

    verificationStarted.current = true;

    try {
      const response = await api.get(
        `/auth/verify-email/${token}`
      );

      setStatus("success");
      setMessage(
        response.data?.message ||
        "Your email has been verified successfully."
      );
    } catch (error) {
      setStatus("error");
      setMessage(
        error.response?.data?.message ||
        "Verification failed. Your link may be invalid or expired."
      );
    }
  };

  if (token) {
    verify();
  } else {
    setStatus("error");
    setMessage("Verification token is missing.");
  }
}, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 text-center shadow-2xl">

        <div className="mb-6 flex justify-center">
          {status === "loading" && (
            <LoaderCircle
              size={64}
              className="animate-spin text-blue-500"
            />
          )}

          {status === "success" && (
            <ShieldCheck
              size={64}
              className="text-emerald-400"
            />
          )}

          {status === "error" && (
            <ShieldAlert
              size={64}
              className="text-red-400"
            />
          )}
        </div>

        <h1 className="mb-3 text-2xl font-bold text-white">
          {status === "loading"
            ? "Verifying Email"
            : status === "success"
            ? "Email Verified!"
            : "Verification Failed"}
        </h1>

        <p className="mb-7 text-sm leading-6 text-slate-400">
          {message}
        </p>

        {status === "success" && (
          <Link
            to="/"
            className="inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            Continue to Login
          </Link>
        )}

        {status === "error" && (
          <Link
            to="/"
            className="inline-flex w-full items-center justify-center rounded-lg bg-slate-700 px-5 py-3 font-semibold text-white transition hover:bg-slate-600"
          >
            Back to Login
          </Link>
        )}

      </div>
    </div>
  );
};

export default VerifyEmail;
