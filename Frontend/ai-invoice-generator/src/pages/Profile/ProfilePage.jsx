import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Building, Loader2, Mail, MapPin, Phone, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { getErrorMessage } from "../../utils/helper";
import InputField from "../../components/ui/InputField";
import Button from "../../components/ui/Button";

const ProfilePage = () => {
  const { user, loading, updateUser } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    businessName: "",
    address: "",
    phone: "",
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        businessName: user.businessName || "",
        address: user.address || "",
        phone: user.phone || "",
      });
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Name cannot be empty.");
      return;
    }

    setIsUpdating(true);
    try {
      const response = await axiosInstance.put(API_PATHS.AUTH.UPDATE_PROFILE, formData);
      updateUser(response.data);
      toast.success("Profile updated successfully!");
    } catch (error) {
      console.error(error);
      toast.error(getErrorMessage(error, "Failed to update profile."));
    } finally {
      setIsUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  const initial = (user?.name || user?.email || "?").charAt(0).toUpperCase();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6 flex items-center gap-4">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-brand-700 text-white flex items-center justify-center text-xl sm:text-2xl font-bold shrink-0">
          {initial}
        </div>
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold text-slate-900 truncate">
            {user?.name}
          </h2>
          <p className="text-sm text-slate-500 truncate">{user?.email}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-lg font-semibold text-slate-900">My Profile</h3>
        </div>

        <form onSubmit={handleUpdateProfile}>
          <div className="p-5 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField
                label="Email Address"
                name="email"
                icon={Mail}
                type="email"
                value={user?.email || ""}
                readOnly
                disabled
              />
              <InputField
                label="Full Name"
                name="name"
                icon={User}
                type="text"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter your full name"
                autoComplete="name"
              />
            </div>

            <div className="pt-6 border-t border-slate-200">
              <h4 className="text-lg font-medium text-slate-900">Business Information</h4>
              <p className="text-sm text-slate-500 mt-1 mb-4">
                This will be used to pre-fill the "Bill From" section of your invoices.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <InputField
                    label="Business Name"
                    name="businessName"
                    icon={Building}
                    type="text"
                    value={formData.businessName}
                    onChange={handleInputChange}
                    placeholder="Your Company LLC"
                    autoComplete="organization"
                  />
                </div>
                <InputField
                  label="Address"
                  name="address"
                  icon={MapPin}
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="123 Main St, Anytown"
                  autoComplete="street-address"
                />
                <InputField
                  label="Phone"
                  name="phone"
                  icon={Phone}
                  type="tel"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="01XXXXXXXXX"
                  autoComplete="tel"
                />
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
            <Button type="submit" isLoading={isUpdating} className="w-full sm:w-auto">
              {isUpdating ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
