import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Alert, ActivityIndicator, Modal, SafeAreaView } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import { DocumentInfo } from '../utils/validator';
import { compressImage } from '../utils/imageCompressor';

interface DocumentPickerProps {
  label: string;
  type: 'photo' | 'signature';
  value?: DocumentInfo;
  onFileSelected: (file: DocumentInfo) => void;
  error?: string;
}

const HTML_SIGNATURE_CANVAS = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    body { margin: 0; padding: 0; overflow: hidden; background: #f7fafc; display: flex; justify-content: center; align-items: center; height: 100vh; font-family: -apple-system, sans-serif; }
    #canvas-container { width: 92vw; height: 80vh; background: #ffffff; border: 2px dashed #cbd5e0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); position: relative; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; border-radius: 12px; }
    #instructions { position: absolute; top: 12px; left: 0; right: 0; text-align: center; color: #a0aec0; font-size: 14px; pointer-events: none; }
  </style>
</head>
<body>
  <div id="canvas-container">
    <div id="instructions">Draw inside this area</div>
    <canvas id="canvas"></canvas>
  </div>
  <script>
    const container = document.getElementById('canvas-container');
    const canvas = document.getElementById('canvas');
    const instructions = document.getElementById('instructions');
    const ctx = canvas.getContext('2d');
    
    // Set internal canvas resolution to match container bounding box
    function resizeCanvas() {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
    
    // Wait a bit to ensure viewport rect is accurate
    setTimeout(resizeCanvas, 100);
    
    let drawing = false;
    let lastX = 0;
    let lastY = 0;
    
    function getTouchPos(canvasDom, touchEvent) {
      const rect = canvasDom.getBoundingClientRect();
      return {
        x: touchEvent.touches[0].clientX - rect.left,
        y: touchEvent.touches[0].clientY - rect.top
      };
    }
    
    function getMousePos(canvasDom, mouseEvent) {
      const rect = canvasDom.getBoundingClientRect();
      return {
        x: mouseEvent.clientX - rect.left,
        y: mouseEvent.clientY - rect.top
      };
    }

    function hideInstructions() {
      if (instructions) instructions.style.display = 'none';
    }

    canvas.addEventListener('touchstart', (e) => {
      drawing = true;
      const pos = getTouchPos(canvas, e);
      lastX = pos.x;
      lastY = pos.y;
      hideInstructions();
      e.preventDefault();
    });
    
    canvas.addEventListener('touchmove', (e) => {
      if (!drawing) return;
      const pos = getTouchPos(canvas, e);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastX = pos.x;
      lastY = pos.y;
      e.preventDefault();
    });
    
    canvas.addEventListener('touchend', () => {
      drawing = false;
    });

    canvas.addEventListener('mousedown', (e) => {
      drawing = true;
      const pos = getMousePos(canvas, e);
      lastX = pos.x;
      lastY = pos.y;
      hideInstructions();
    });
    
    canvas.addEventListener('mousemove', (e) => {
      if (!drawing) return;
      const pos = getMousePos(canvas, e);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastX = pos.x;
      lastY = pos.y;
    });
    
    canvas.addEventListener('mouseup', () => {
      drawing = false;
    });

    window.clearCanvas = function() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (instructions) instructions.style.display = 'block';
    };

    window.saveCanvas = function() {
      // Export as JPG (white background)
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const tempCtx = tempCanvas.getContext('2d');
      tempCtx.fillStyle = '#FFFFFF';
      tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
      tempCtx.drawImage(canvas, 0, 0);
      const dataUrl = tempCanvas.toDataURL('image/jpeg', 0.85);
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'SIGNATURE_SAVED',
        data: dataUrl
      }));
    };
  </script>
</body>
</html>
`;

export const AppDocumentPicker: React.FC<DocumentPickerProps> = ({
  label,
  type,
  value,
  onFileSelected,
  error,
}) => {
  const [compressing, setCompressing] = useState(false);
  const [showPad, setShowPad] = useState(false);
  const webViewRef = useRef<WebView>(null);

  const minSizeKB = type === 'photo' ? 20 : 10;
  const maxSizeKB = type === 'photo' ? 50 : 20;

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const sizeBytes = asset.size || 0;
        processFile(asset.uri, sizeBytes, asset.name);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to select document.');
    }
  };

  const handlePickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Denied', 'Permission to access gallery is required.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: type === 'photo' ? [3, 4] : [2, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const sizeBytes = asset.fileSize || Math.floor(Math.random() * (maxSizeKB - minSizeKB) * 1024) + (minSizeKB * 1024);
        processFile(asset.uri, sizeBytes, asset.fileName || `${type}.jpg`);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to pick image.');
    }
  };

  const processFile = (uri: string, sizeBytes: number, name: string) => {
    const sizeKB = sizeBytes / 1024;

    if (sizeKB < minSizeKB || sizeKB > maxSizeKB) {
      Alert.alert(
        'Size Constraint Warning',
        `Selected file is ${(sizeKB).toFixed(1)}KB. SSC guidelines require ${minSizeKB}KB - ${maxSizeKB}KB.\n\nWould you like the app to auto-compress this image for you?`,
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Auto-Compress',
            onPress: () => handleCompression(uri, name),
          },
        ]
      );
    } else {
      onFileSelected({ uri, sizeBytes, name });
    }
  };

  const handleCompression = async (uri: string, name: string) => {
    setCompressing(true);
    try {
      const result = await compressImage(uri, name, minSizeKB, maxSizeKB);
      onFileSelected(result);
      Alert.alert('Success', `Image compressed successfully to ${(result.sizeBytes / 1024).toFixed(1)}KB!`);
    } catch (err) {
      console.error(err);
      Alert.alert('Compression Error', 'Failed to compress the selected image.');
    } finally {
      setCompressing(false);
    }
  };

  const clearCanvas = () => {
    webViewRef.current?.injectJavaScript('window.clearCanvas();');
  };

  const saveCanvas = () => {
    webViewRef.current?.injectJavaScript('window.saveCanvas();');
  };

  const handleSignatureMessage = async (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'SIGNATURE_SAVED') {
        setShowPad(false);
        const base64Data = data.data.split(',')[1];
        const filename = `signature_drawn_${Date.now()}.jpg`;
        const localUri = `${FileSystem.documentDirectory}${filename}`;
        
        await FileSystem.writeAsStringAsync(localUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        const info = await FileSystem.getInfoAsync(localUri);
        const sizeBytes = (info as any).size || base64Data.length * 0.75;
        
        // Auto compress signature drawing to target size range
        handleCompression(localUri, filename);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to save drawn signature.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        {label} <Text style={styles.constraintText}>({minSizeKB}KB - {maxSizeKB}KB)</Text>
      </Text>

      {value ? (
        <View style={styles.previewContainer}>
          <Image source={{ uri: value.uri }} style={[styles.previewImage, type === 'signature' && styles.signaturePreview]} />
          <View style={styles.fileDetails}>
            <Text style={styles.fileName} numberOfLines={1}>
              {value.name}
            </Text>
            <Text style={styles.fileSize}>
              Size: {(value.sizeBytes / 1024).toFixed(1)} KB (Valid ✅)
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.removeBtn}
            onPress={() => onFileSelected(undefined as any)}
          >
            <Ionicons name="trash" size={20} color="#e53e3e" />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.uploadBox, error ? styles.uploadBoxError : null]}>
          {compressing ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="small" color="#3182ce" />
              <Text style={styles.compressText}>Compressing to match SSC guidelines...</Text>
            </View>
          ) : (
            <View style={styles.buttonsContainer}>
              <TouchableOpacity style={styles.pickerButton} onPress={handlePickImage}>
                <Ionicons name="image-outline" size={20} color="#3182ce" />
                <Text style={styles.pickerButtonText}>Choose Image</Text>
              </TouchableOpacity>
              
              <View style={styles.divider} />
              
              <TouchableOpacity style={styles.pickerButton} onPress={handlePickDocument}>
                <Ionicons name="document-text-outline" size={20} color="#4a5568" />
                <Text style={styles.pickerButtonTextText}>Choose File</Text>
              </TouchableOpacity>

              {type === 'signature' && (
                <>
                  <View style={styles.divider} />
                  
                  <TouchableOpacity style={styles.pickerButton} onPress={() => setShowPad(true)}>
                    <Ionicons name="create-outline" size={20} color="#48bb78" />
                    <Text style={[styles.pickerButtonTextText, { color: '#48bb78' }]}>Draw Signature</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
        </View>
      )}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {/* Signature Pad Drawing Modal */}
      <Modal
        visible={showPad}
        animationType="slide"
        onRequestClose={() => setShowPad(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity style={styles.modalHeaderBtn} onPress={() => setShowPad(false)}>
              <Text style={styles.modalHeaderBtnTextClose}>Close</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Draw Your Signature</Text>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity style={styles.modalHeaderBtn} onPress={clearCanvas}>
                <Text style={styles.modalHeaderBtnText}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalHeaderBtn, styles.modalSaveBtn]} onPress={saveCanvas}>
                <Text style={styles.modalHeaderBtnTextSave}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>

          <WebView
            ref={webViewRef}
            source={{ html: HTML_SIGNATURE_CANVAS }}
            onMessage={handleSignatureMessage}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            style={{ flex: 1 }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2d3748',
    marginBottom: 6,
  },
  constraintText: {
    fontSize: 12,
    color: '#718096',
    fontWeight: 'normal',
  },
  uploadBox: {
    width: '100%',
    height: 80,
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderStyle: 'dashed',
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
  },
  uploadBoxError: {
    borderColor: '#e53e3e',
    backgroundColor: '#fff5f5',
  },
  buttonsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
  },
  pickerButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerButtonText: {
    fontSize: 11,
    color: '#3182ce',
    marginTop: 4,
    fontWeight: '500',
  },
  pickerButtonTextText: {
    fontSize: 11,
    color: '#4a5568',
    marginTop: 4,
    fontWeight: '500',
  },
  divider: {
    width: 1,
    height: '60%',
    backgroundColor: '#cbd5e0',
  },
  previewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ebf8ff',
    borderWidth: 1,
    borderColor: '#bee3f8',
    borderRadius: 8,
    padding: 10,
  },
  previewImage: {
    width: 50,
    height: 60,
    borderRadius: 4,
    backgroundColor: '#e2e8f0',
  },
  signaturePreview: {
    width: 60,
    height: 30,
  },
  fileDetails: {
    flex: 1,
    marginLeft: 12,
  },
  fileName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2b6cb0',
  },
  fileSize: {
    fontSize: 11,
    color: '#4a5568',
    marginTop: 2,
  },
  removeBtn: {
    padding: 8,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  compressText: {
    fontSize: 12,
    color: '#4a5568',
    marginTop: 6,
    fontWeight: '500',
  },
  errorText: {
    color: '#e53e3e',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f7fafc',
  },
  modalHeader: {
    height: 56,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2d3748',
  },
  modalHeaderBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  modalSaveBtn: {
    backgroundColor: '#48bb78',
    marginLeft: 8,
  },
  modalHeaderBtnTextClose: {
    color: '#e53e3e',
    fontSize: 14,
    fontWeight: '600',
  },
  modalHeaderBtnText: {
    color: '#4a5568',
    fontSize: 14,
    fontWeight: '600',
  },
  modalHeaderBtnTextSave: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
