import React from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../appIcon';

const NotFound = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="text-center max-w-md">
        <h1 className="text-9xl font-bold text-primary opacity-20">404</h1>
        <h2 className="text-2xl font-semibold text-foreground mb-2 mt-2">Page Not Found</h2>
        <p className="text-muted-foreground mb-8">
          The page you're looking for doesn't exist. Let's get you back!
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => window.history?.back()}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium text-sm hover:opacity-90 transition-opacity"
          >
            <Icon name="ArrowLeft" size={16} />
            Go Back
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-muted text-foreground rounded-xl font-medium text-sm hover:bg-muted/80 transition-colors"
          >
            <Icon name="Home" size={16} />
            Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
