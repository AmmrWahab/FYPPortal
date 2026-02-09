#include<iostream>
using namespace std;

class patient{
      private;
      int patient_id;
      string patient_name;
      string disease;
      
      public;
      patient(){
                patient_id=0;
                patient_name = "";
                disease = "";
                
                }
      void input(){
           cout << "Enter Patient ID";
           cin >> patient_id;
           cin.ignore();
           cout << "enter patient name";
           cin >> patient_name;
           getline(cin,patient_name);
           cout << "Enter Disease: ";
        getline(cin, disease);
    }

    void output() {
        cout << "ID: " << patient_id
             << ", Name: " << patient_name
             << ", Disease: " << disease << endl;
    }

    int getID() {
        return patient_id;
    }
};
class Node {
public:
    Patient data;
    Node* left;
    Node* right;

    Node(Patient p) {
        data = p;
        left = NULL;
        right = NULL;
    }
};
class BST {
private:
    Node* root;
    Node* insert(Node* node, Patient p) {
        if (node == NULL) {
            return new Node(p);
        }

        if (p.getID() < node->data.getID()) {
            node->left = insert(node->left, p);
        } else {
            node->right = insert(node->right, p);
        }
        return node;
    }
      void inorder(Node* node) {
        if (node != NULL) {
            inorder(node->left);
            node->data.output();
            inorder(node->right);
        }
    }
     Node* search(Node* node, int id) {
        if (node == NULL || node->data.getID() == id) {
            return node;
        }

        if (id < node->data.getID()) {
            return search(node->left, id);
        } else {
            return search(node->right, id);
        }
    }
    public:
    BST() {
        root = NULL;
    }

    void insertPatient(Patient p) {
        root = insert(root, p);
    }

    void display() {
        cout << "\nPatient Records (Inorder Traversal):\n";
        inorder(root);
    }

    void searchPatient(int id) {
        Node* result = search(root, id);
        if (result != NULL) {
            cout << "\nPatient Found:\n";
            result->data.output();
        } else {
            cout << "\nPatient not found.\n";
        }
    }
};
int main() {
    BST tree;
    int choice;

    do {
        cout << "\n1. Insert Patient";
        cout << "\n2. Display All Patients";
        cout << "\n3. Search Patient by ID";
        cout << "\n4. Exit";
        cout << "\nEnter your choice: ";
        cin >> choice;

        if (choice == 1) {
            Patient p;
            p.input();
            tree.insertPatient(p);
        } 
        else if (choice == 2) {
            tree.display();
        } 
        else if (choice == 3) {
            int id;
            cout << "Enter patient ID to search";
            cin >> id;
            tree.seachPatient(id);
            
            }
            } while (choice! = 4);
            return 0;
            
            
            
}
            
