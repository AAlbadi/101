import React from 'react';
import { Icon } from '@iconify/react';
import { motion } from 'framer-motion';

const Hero: React.FC = () => {
  const features = [
    {
      icon: 'fluent-emoji-3d:camping',
      title: 'Premium RVs',
      description: 'Handpicked luxury campers'
    },
    {
      icon: 'fluent-emoji-3d:shield',
      title: 'Fully Insured',
      description: 'Complete peace of mind'
    },
    {
      icon: 'fluent-emoji-3d:star',
      title: '4.8★ Rated',
      description: 'Trusted by thousands'
    },
    {
      icon: 'fluent-emoji-3d:rocket',
      title: 'Instant Booking',
      description: 'Reserve in seconds'
    }
  ];

  return (
    <div className="relative bg-gradient-to-br from-gray-50 via-white to-gray-100 py-16 px-4 overflow-hidden">
      {/* Floating background elements */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-pink-200/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-200/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Main Hero Text */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.6, -0.05, 0.01, 0.99] }}
          className="text-center mb-16"
        >
          <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
            Find your perfect
            <span className="block mt-2">
              <span className="relative inline-block">
                <span className="text-gradient bg-clip-text text-transparent bg-gradient-to-r from-pink-500 via-red-500 to-orange-500">
                  adventure
                </span>
                <motion.svg
                  className="absolute -bottom-2 left-0 w-full"
                  height="12"
                  viewBox="0 0 300 12"
                  fill="none"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.5, delay: 0.5 }}
                >
                  <path
                    d="M2 10C80 3 220 3 298 10"
                    stroke="url(#gradient)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#ec4899" />
                      <stop offset="50%" stopColor="#ef4444" />
                      <stop offset="100%" stopColor="#f97316" />
                    </linearGradient>
                  </defs>
                </motion.svg>
              </span>
            </span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto font-medium">
            Explore the world in comfort. Book verified RVs and campers from trusted hosts.
          </p>
        </motion.div>

        {/* Feature Cards with 3D Icons */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-6"
        >
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                delay: 0.4 + index * 0.1,
                ease: [0.6, -0.05, 0.01, 0.99]
              }}
              whileHover={{
                y: -8,
                transition: { duration: 0.3 }
              }}
              className="bg-white rounded-2xl p-6 shadow-md hover:shadow-2xl transition-all duration-300 border border-gray-100"
            >
              <motion.div
                className="mb-4"
                whileHover={{
                  scale: 1.1,
                  rotateY: 15,
                  transition: { duration: 0.3 }
                }}
                style={{ perspective: 1000 }}
              >
                <Icon
                  icon={feature.icon}
                  className="w-16 h-16 mx-auto icon-3d"
                  style={{
                    filter: 'drop-shadow(0 10px 20px rgba(0, 0, 0, 0.15))',
                    transformStyle: 'preserve-3d'
                  }}
                />
              </motion.div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">{feature.title}</h3>
              <p className="text-sm text-gray-600">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="mt-16 grid grid-cols-3 gap-8 max-w-3xl mx-auto"
        >
          {[
            { number: '100+', label: 'Premium RVs' },
            { number: '500+', label: 'Happy Travelers' },
            { number: '50+', label: 'Cities' }
          ].map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-gray-900 mb-2">
                {stat.number}
              </div>
              <div className="text-sm md:text-base text-gray-600 font-medium">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default Hero;
